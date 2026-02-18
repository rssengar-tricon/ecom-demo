/**
 * Order API: get by id, ensure order exists, update order custom fields.
 * Uses core API client for all HTTP.
 */
import * as api from '../core/api';
import { CART, ORDERS, ORDERS_BY_ID } from '../constants/api';
import { countryService } from '../services/countryService';
import { storeService } from '../services/storeService';

const ORDER_EXPAND = [
  'lineItems[*].discountedPricePerQuantity[*].discountedPrice.includedDiscounts[*].discount',
  'lineItems[*].price.discounted.discount',
  'discountCodes[*].discountCode',
  'paymentInfo.payments[*]',
];

const handleError = (e) => {
  console.error('CART ERROR:', {
    message: e?.message,
    status: e?.status,
    statusCode: e?.statusCode,
    body: e?.body,
    stack: e?.stack,
  });
  const message =
    (e?.body && e.body.message) || e?.message || 'Unknown cart error';
  sessionStorage.setItem('error', message);
};

export const getOrderById = async (orderId) => {
  try {
    const res = await api.get(ORDERS_BY_ID(orderId), { expand: ORDER_EXPAND });

    if (!res.ok) throw new Error('Failed to fetch order');
    return await res.json();
  } catch (e) {
    console.error('Error fetching order:', e);
    handleError(e);
    return null;
  }
};

export const ensureOrderExists = async (cartId, cartVersion) => {
  try {
    const queryRes = await api.get(ORDERS, {
      where: `cart(id = "${cartId}")`,
      sort: 'createdAt desc',
      limit: '1',
      expand: 'paymentInfo.payments[*]',
    });

    if (queryRes.ok) {
      const queryData = await queryRes.json();
      const results = queryData?.results || [];
      if (results.length > 0) {
        let existingOrder = results[0];
        sessionStorage.setItem('orderId', existingOrder.id);

        if (!existingOrder.custom || existingOrder.custom.fields?.['isOrderFromAmberCountry'] === undefined) {
          existingOrder = await updateOrderCustomFields(existingOrder);
        }

        return existingOrder;
      }
    }

    let finalVersion = cartVersion;
    try {
      const cartRes = await api.get(CART, { cartId });
      if (cartRes.ok) {
        const cartData = await cartRes.json();
        finalVersion = cartData.version;
      }
    } catch (verErr) {
      console.warn('Could not fetch latest cart version, using passed version:', verErr);
    }

    if (!finalVersion) {
      console.warn('No order found and no cartVersion present; skipping client-side order creation.');
      return null;
    }

    const createRes = await api.post(ORDERS, {
      cart: { id: cartId },
      version: parseInt(finalVersion, 10),
    });

    if (!createRes.ok) {
      throw new Error(`Failed to create order: ${createRes.status}`);
    }

    let createdOrder = await createRes.json();
    if (createdOrder?.id) {
      sessionStorage.setItem('orderId', createdOrder.id);
      createdOrder = await updateOrderCustomFields(createdOrder);
    }
    return createdOrder;
  } catch (e) {
    console.warn('ensureOrderExists error, retrying query:', e?.message || e);
    try {
      const retry = await api.get(ORDERS, {
        where: `cart(id = "${cartId}")`,
        sort: 'createdAt desc',
        limit: '1',
        expand: 'paymentInfo.payments[*]',
      });

      if (retry.ok) {
        const retryData = await retry.json();
        const results = retryData?.results || [];
        if (results.length > 0) {
          const existingOrder = results[0];
          sessionStorage.setItem('orderId', existingOrder.id);
          return existingOrder;
        }
      }
    } catch {}
    return null;
  }
};

/**
 * Updates order with "Amber Country" and "Legal Entity" custom fields.
 */
export const updateOrderCustomFields = async (order) => {
  if (!order || !order.id) return order;

  try {
    const billingAddress = order.billingAddress;

    let isAmberCountryOrder = false;
    if (billingAddress?.country) {
      try {
        const amberList = await countryService.fetchAmberCountries();
        isAmberCountryOrder = amberList.includes(billingAddress.country);
      } catch (e) {
        console.warn('Error fetching amber countries:', e);
      }
    }

    let legalEntityCode = null;
    try {
      const storeId = process.env.REACT_APP_STORE_ID;
      if (storeId) {
        const store = await storeService.fetchStore(storeId);
        legalEntityCode = store?.custom?.fields?.LegalEntityCode || store?.custom?.fields?.legalEntityCode;
      }
    } catch (storeErr) {
      console.warn('Failed to fetch store for legalEntityCode:', storeErr?.message);
    }

    const customFields = {
      isOrderFromAmberCountry: isAmberCountryOrder,
    };
    if (legalEntityCode) {
      customFields.legalEntityCode = legalEntityCode;
    }

    const updateRes = await api.put(ORDERS_BY_ID(order.id), {
      version: order.version,
      actions: [
        {
          action: 'setCustomType',
          type: {
            key: 'order-legal-entity-data',
            typeId: 'type',
          },
          fields: customFields,
        },
      ],
    });

    if (updateRes.ok) {
      const updatedOrder = await updateRes.json();
      return updatedOrder;
    }
    console.warn(`Failed to update order custom fields: ${updateRes.status}`);
    return order;
  } catch (err) {
    console.warn('Failed to set order custom fields:', err?.message || err);
    return order;
  }
};
