import * as api from '../core/api';
import { ORDERS, ORDERS_BY_ID, PAYMENT_CREATE } from '../constants/api';
import { countryService } from './countryService';

const OrderService = {
  createOrder: async (cart, paymentMethod = 'Invoice', billingAddress = null) => {
    try {
      // 2. Prepare Custom Fields Data (Amber Country + Legal Entity)
      // fetch amber countries
      let isAmberCountryOrder = false;
      if (billingAddress?.country) {
        try {
          // Fetch amber countries fresh (no cache)
          const amberList = await countryService.fetchAmberCountries();
          isAmberCountryOrder = amberList.includes(billingAddress.country);
        } catch (err) {
          console.error('Error checking amber country:', err);
        }
      }

      // fetch legal entity from store
      let legalEntityCode = null;
      try {
        const storeId = process.env.REACT_APP_STORE_ID;
        if (storeId) {
          const { storeService } = await import('./storeService');
          const store = await storeService.fetchStore(storeId);
          legalEntityCode = store?.custom?.fields?.LegalEntityCode;
        } else {
          console.warn('REACT_APP_STORE_ID is missing');
        }
      } catch (storeError) {
        console.error('Error fetching store for legal entity:', storeError);
      }

      // 1. Create Order from Cart via backend
      const createOrderRes = await api.post(ORDERS, {
        cartId: cart.id,
        cart: {
          id: cart.id,
          typeId: 'cart',
        },
        version: cart.version,
      });

      if (!createOrderRes.ok) {
        const errorData = await createOrderRes.json().catch(() => ({}));
        throw new Error(errorData.error || `Failed to create order: ${createOrderRes.status}`);
      }

      let order = await createOrderRes.json();

      // 3. Set Consolidated Custom Type
      try {
        const customTypeKey = 'order-legal-entity-data'; // This type now supports both fields
        const customFields = {
          'isOrderFromAmberCountry': isAmberCountryOrder
        };

        if (legalEntityCode) {
          customFields['legalEntityCode'] = legalEntityCode;
        }

        const updateBody = {
          version: order.version,
          actions: [
            {
              action: 'setCustomType',
              type: {
                key: customTypeKey,
                typeId: 'type'
              },
              fields: customFields
            }
          ]
        };

        const updateOrderRes = await api.put(ORDERS_BY_ID(order.id), updateBody);

        if (!updateOrderRes.ok) {
          throw new Error(`Failed to update order custom fields: ${updateOrderRes.status}`);
        }

        order = await updateOrderRes.json();

      } catch (customFieldError) {
        console.error('=== FAILED to set custom fields ===', customFieldError);
      }

      // 4. Create Payment Logic
      // Skip payment creation for Invoice orders as requested
      if (paymentMethod !== 'Invoice') {
        try {
          // Use totalGross (Total including tax) if available, otherwise fallback to totalPrice (Net)
          const amountCent = order.taxedPrice?.totalGross?.centAmount || order.totalPrice?.centAmount || 0;
          const currencyCode = order.taxedPrice?.totalGross?.currencyCode || order.totalPrice?.currencyCode || 'USD';

          let interfaceId = '';
          let methodInfo = {};

          interfaceId = `STRIPE-${order.id}`;
          methodInfo = {
            paymentInterface: 'Stripe',
            method: 'card'
          };

          // Create Payment via backend
          const paymentDraft = {
            amountPlanned: {
              currencyCode,
              centAmount: amountCent,
            },
            paymentMethodInfo: methodInfo,
            interfaceId: interfaceId,
            transactions: [
              {
                type: 'Charge',
                amount: {
                  currencyCode,
                  centAmount: amountCent,
                },
                state: 'Success',
                interactionId: interfaceId,
              },
            ],
          };

          const paymentRes = await api.post(PAYMENT_CREATE, paymentDraft);

          if (!paymentRes.ok) {
            throw new Error(`Failed to create payment: ${paymentRes.status}`);
          }

          const payment = await paymentRes.json();

          // 3. Add Payment to Order via backend update
          const addPaymentBody = {
            version: order.version,
            actions: [
              {
                action: 'addPayment',
                payment: {
                  typeId: 'payment',
                  id: payment.id,
                },
              },
            ],
          };

          const updatedOrderRes = await api.put(ORDERS_BY_ID(order.id), addPaymentBody);

          if (!updatedOrderRes.ok) {
            throw new Error(`Failed to add payment to order: ${updatedOrderRes.status}`);
          }

          return await updatedOrderRes.json();

        } catch (paymentErr) {
          console.error('Failed to attach payment to order:', paymentErr);
          // Return the original order if payment fails (it's already placed)
          return order;
        }
      }

      return order;

    } catch (error) {
      console.error('Order creation failed:', error);
      throw error;
    }
  },
};

export default OrderService;
