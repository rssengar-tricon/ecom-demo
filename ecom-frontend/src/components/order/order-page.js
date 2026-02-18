import React, { useEffect, useState, useRef } from 'react';
import { useSearchParams, useNavigate, useParams } from 'react-router-dom';
import { ensureOrderExists, getOrderById, getProductById, getCategoryById } from '../../util/cartUtil';
import * as api from '../../core/api';
import { CHECKOUT_SESSION, PAYMENT_INTENT, PAYMENT_CREATE, ORDERS_BY_ID } from '../../constants/api';
import OrderConfirmation from './OrderConfirmation';

const OrderPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [products, setProducts] = useState([]);
  const [customerEmail, setCustomerEmail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [nextSteps, setNextSteps] = useState([]);

  // Confirmation content fetching is now integrated into fetchOrderData


  // Retrieve order identifiers
  const sessionId = searchParams.get('session_id');
  const paymentIntentId = searchParams.get('payment_intent');
  const storedOrderId = sessionStorage.getItem('orderId');

  const processedRef = useRef(false);

  // Helper to format date (needed for data processing)
  const formatDate = (dateString, options = { day: 'numeric', month: 'short', year: 'numeric' }) => {
    if (!dateString) return '';
    try {
      return new Date(dateString).toLocaleDateString('en-GB', options);
    } catch (e) {
      return dateString;
    }
  };

  useEffect(() => {
    const fetchOrderData = async () => {
      if (processedRef.current) return;
      processedRef.current = true;

      const startTime = Date.now();
      const minLoadTime = 2000; // 2 seconds

      try {
        let currentOrder = null;
        let cartId = null;

        // 1. Resolve Cart ID from Stripe Session/Intent if present
        if (sessionId || paymentIntentId) {
          let cartVersion = null;

          if (sessionId) {
            const res = await api.get(CHECKOUT_SESSION(sessionId));
            if (!res.ok) throw new Error('Failed to retrieve session');
            const data = await res.json();
            cartId = data.metadata?.cartId;
            cartVersion = data.metadata?.cartVersion;
          } else if (paymentIntentId) {
            const res = await api.get(PAYMENT_INTENT(paymentIntentId));
            if (!res.ok) throw new Error('Failed to retrieve payment intent');
            const data = await res.json();
            cartId = data.metadata?.cartId;
            cartVersion = data.metadata?.cartVersion;
          }

          if (cartId) {
            currentOrder = await ensureOrderExists(cartId, cartVersion);

            // Manual payment creation for Card/Stripe flow
            if (currentOrder && paymentIntentId) {
              // Check if payment already exists to avoid duplicates
              const hasPayment = currentOrder.paymentInfo?.payments?.length > 0;

              if (!hasPayment) {
                try {
                  // Use totalGross (Total including tax) if available
                  const amountCent = currentOrder.taxedPrice?.totalGross?.centAmount || currentOrder.totalPrice?.centAmount || 0;
                  const currencyCode = currentOrder.taxedPrice?.totalGross?.currencyCode || currentOrder.totalPrice?.currencyCode || 'USD';

                  // Create Payment via backend API
                  const paymentDraft = {
                    amountPlanned: {
                      currencyCode,
                      centAmount: amountCent,
                    },
                    paymentMethodInfo: {
                      paymentInterface: 'Stripe',
                      method: 'card'
                    },
                    interfaceId: paymentIntentId
                  };

                  const paymentRes = await api.post(PAYMENT_CREATE, paymentDraft);

                  if (!paymentRes.ok) throw new Error(`Failed to create payment: ${paymentRes.status}`);
                  const payment = await paymentRes.json();

                  // Add Payment to Order via backend API
                  const updatedOrderRes = await api.put(ORDERS_BY_ID(currentOrder.id), {
                    version: currentOrder.version,
                    actions: [
                      {
                        action: 'addPayment',
                        payment: {
                          typeId: 'payment',
                          id: payment.id,
                        },
                      },
                    ],
                  });

                  if (!updatedOrderRes.ok) throw new Error(`Failed to update order: ${updatedOrderRes.status}`);

                  console.log('Payment manually attached to order');
                  currentOrder = await updatedOrderRes.json();

                } catch (payErr) {
                  console.error('Failed to create manual payment:', payErr);
                }
              }
            }
          }
        }
        else if (storedOrderId) {
          currentOrder = await getOrderById(storedOrderId);
        }

        if (!currentOrder) {
          // Fallback logic
        } else {
          setOrder(currentOrder);
          setCustomerEmail(currentOrder.customerEmail || '');

          sessionStorage.removeItem('cartId');
          localStorage.removeItem('cartId');
          sessionStorage.removeItem('productStoreMap');
          import('../../util/cartUtil').then(({ emitCartUpdate }) => {
            if (emitCartUpdate) emitCartUpdate(null);
          });

          // Process Line Items - Manual Aggregation by Association Key
          const currency = currentOrder.totalPrice?.currencyCode || 'USD';

          console.log('=== ORDER CONFIRMATION DEBUG ===');
          console.log('Total line items:', currentOrder.lineItems?.length);

          // Product Type IDs
          const PASS_PRODUCT_TYPE_ID = '245f0ef1-aa42-4822-aec3-b77791f57c56';
          const ADDON_PRODUCT_TYPE_ID = '2e2320cf-8fb9-4a67-898e-75714e566c7d';

          // Group line items by association-key
          const associationGroups = {};

          currentOrder.lineItems.forEach(item => {
            const assocKey = item.custom?.fields?.['association-key'];
            if (assocKey) {
              if (!associationGroups[assocKey]) {
                associationGroups[assocKey] = { passes: [], addons: [] };
              }

              const productTypeId = item.productType?.id;
              if (productTypeId === PASS_PRODUCT_TYPE_ID) {
                associationGroups[assocKey].passes.push(item);
              } else if (productTypeId === ADDON_PRODUCT_TYPE_ID) {
                associationGroups[assocKey].addons.push(item);
              }
            }
          });

          console.log('Association groups:', Object.keys(associationGroups).map(key => ({
            key,
            passCount: associationGroups[key].passes.length,
            addonCount: associationGroups[key].addons.length,
            totalPassQty: associationGroups[key].passes.reduce((sum, p) => sum + (p.quantity || 1), 0),
            totalAddonCount: associationGroups[key].addons.length
          })));

          let confirmationProductId = null;
          const productsList = await Promise.all(Object.entries(associationGroups).map(async ([assocKey, group]) => {
            // Use the first pass as the representative
            const firstPass = group.passes[0];
            if (!firstPass) return null;

            // Fetch Product Details first to get catalog price/metadata
            const productData = await getProductById(firstPass.productId);

            // Calculate total quantity for all passes in this group
            const totalPassQuantity = group.passes.reduce((sum, pass) => sum + (pass.quantity || 1), 0);

            // Use UNIT price directly from the first pass item (Commercetools source of truth)
            // If discounted, 'value' is original, 'discounted.value' is actual.
            let unitPassPrice = 0;
            let unitOriginalPrice = 0;

            if (firstPass.price) {
              if (firstPass.price.discounted) {
                unitPassPrice = firstPass.price.discounted.value.centAmount;
                unitOriginalPrice = firstPass.price.value.centAmount;
              } else {
                unitPassPrice = firstPass.price.value.centAmount;
                // No discount in line item structure
                unitOriginalPrice = 0;
              }
            }

            // Product Data Processing
            let productName = 'Unknown Product';
            let productLocation = null;
            let productDate = null;
            let startDate = null;
            let endDate = null;

            if (productData) {
              const currentData = productData.masterData?.current || productData.masterData?.staged;

              // 1. Name
              const nameObj = currentData?.name;
              if (nameObj) {
                productName = nameObj['en-US'] || nameObj['en'] || Object.values(nameObj)[0];
              }

              // 2. Fallback: Check Catalog Price if we don't have an original price yet
              // This handles cases like "Early Bird" where the selected price is lower but not via structural discount
              if (unitOriginalPrice === 0 || unitOriginalPrice <= unitPassPrice) {
                // Find correct variant
                const allVariants = [currentData.masterVariant, ...(currentData.variants || [])];
                const variant = allVariants.find(v => v.id === firstPass.variant.id) || currentData.masterVariant;

                if (variant && variant.prices) {
                  const currency = firstPass.price?.value?.currencyCode || 'USD';
                  // Try to find the highest price for this currency to show as "Original"
                  // (Assuming standard price is higher than early bird)
                  const prices = variant.prices.filter(p => p.value.currencyCode === currency);
                  if (prices.length > 0) {
                    // Sort descending
                    prices.sort((a, b) => b.value.centAmount - a.value.centAmount);
                    const highestPrice = prices[0].value.centAmount;

                    if (highestPrice > unitPassPrice) {
                      unitOriginalPrice = highestPrice;
                    }
                  }
                }
              }

              // 3. Location (from Category)
              const categories = currentData?.categories;
              if (categories && categories.length > 0) {
                const categoryData = await getCategoryById(categories[0].id);
                if (!confirmationProductId && categoryData?.custom?.fields?.confirmationProduct?.id) {
                  confirmationProductId = categoryData.custom.fields.confirmationProduct.id;
                }
                // Check for utilityProduct (Configuration Product)
                const utilityProductRef = categoryData?.custom?.fields?.utilityProduct;
                if (utilityProductRef) {
                  let configProduct = utilityProductRef.obj;
                  if (!configProduct) {
                    configProduct = await getProductById(utilityProductRef.id);
                  }

                  if (configProduct) {
                    const configAttributes = configProduct.masterData?.current?.masterVariant?.attributes ||
                      configProduct.masterData?.staged?.masterVariant?.attributes || [];

                    const eventVenue = configAttributes.find(a => a.name === 'event-venue')?.value;
                    const eventLocation = configAttributes.find(a => a.name === 'event-location')?.value;

                    if (eventVenue && eventLocation) {
                      productLocation = `${eventVenue}, ${eventLocation}`;
                    } else {
                      productLocation = eventVenue || eventLocation;
                    }
                  }
                } else if (categoryData?.custom?.fields?.venue) {
                  productLocation = categoryData.custom.fields.venue;
                }
              }

              // 4. Dates (Attributes)
              let attributes = currentData?.masterVariant?.attributes || currentData?.attributes || [];

              if (currentData) {
                const allVariants = [currentData.masterVariant, ...(currentData.variants || [])];
                const match = allVariants.find(v => v.id === firstPass.variant.id);
                if (match) attributes = match.attributes;
              }

              if (firstPass.variant?.attributes) {
                attributes = firstPass.variant.attributes;
              }

              startDate = attributes.find(a => a.name === 'pass-validity-start-date' || a.name === 'passValidityStartDate')?.value;
              endDate = attributes.find(a => a.name === 'pass-validity-end-date' || a.name === 'passValidityEndDate')?.value;

              if (startDate && endDate) {
                productDate = `${formatDate(startDate)} – ${formatDate(endDate)}`;
              } else if (startDate) {
                productDate = formatDate(startDate);
              }
            }

            // Use UNIT prices
            const productObj = {
              id: firstPass.id,
              name: productName,
              price: unitPassPrice,
              originalPrice: unitOriginalPrice > unitPassPrice ? unitOriginalPrice : null,
              date: productDate,
              startDate: startDate,
              endDate: endDate,
              location: productLocation,
              addOnsCount: group.addons.length,  // Count of addon line items
              quantity: totalPassQuantity  // Total quantity of passes
            };

            return productObj;
          }));

          setProducts(productsList.filter(Boolean));

          if (confirmationProductId) {
            try {
              const product = await getProductById(confirmationProductId);
              if (product) {
                const current = product.masterData?.current || product.masterData?.staged;
                const attributes = current?.masterVariant?.attributes || [];
                const stepsAttr = attributes.find(a => a.name === 'payByCardConfirmation');

                if (stepsAttr?.value && Array.isArray(stepsAttr.value)) {
                  const formattedSteps = stepsAttr.value.map((stepAttrs) => {
                    let title = '';
                    let description = '';
                    let icon = 'file';

                    const getLocText = (val) => {
                      if (!val) return '';
                      if (typeof val === 'string') return val;
                      return val['en-US'] || val['en'] || Object.values(val)[0] || '';
                    };

                    if (Array.isArray(stepAttrs)) {
                      const titleAttr = stepAttrs.find(x => x.name === 'title');
                      const textAttr = stepAttrs.find(x => x.name === 'text');
                      title = getLocText(titleAttr?.value);
                      description = getLocText(textAttr?.value);
                    }
                    return { title, description, icon };
                  });
                  if (formattedSteps.length > 0) setNextSteps(formattedSteps);
                }
              }
            } catch (err) {
              console.warn(err);
            }
          }
        }

      } catch (err) {
        console.error('Error fetching order details:', err);
        setError('Failed to load order details.');
      } finally {
        // Ensure explicit 3-second delay
        const elapsedTime = Date.now() - startTime;
        const remainingTime = Math.max(0, minLoadTime - elapsedTime);

        setTimeout(() => {
          setLoading(false);
        }, remainingTime);
      }
    };

    fetchOrderData();
  }, [sessionId, paymentIntentId, storedOrderId]);

  const { eventKey } = useParams();

  // ... (existing code)

  const handleReturnHome = () => {
    navigate(`/${eventKey}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-gray-600 text-lg">Loading order details...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB]">
      <OrderConfirmation
        orderData={order}
        products={products}
        customerEmail={customerEmail}
        loading={false}
        error={error}
        onReturnHome={handleReturnHome}
        nextSteps={nextSteps}
        sidebar={
          <div className="hidden lg:block w-[327px] md:w-[400px]">
            {/* Sidebar placeholder to maintain layout width */}
          </div>
        }
      />
    </div>
  );
};

export default OrderPage;
