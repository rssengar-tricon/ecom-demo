import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useToast } from '../shared/ToastContext';
import * as api from '../../core/api';
import { CART_SHARED_BY_TOKEN, CUSTOMER_GROUPS, PRODUCTS_BY_ID } from '../../constants/api';
import { cartService } from '../../services/cartService';
import Loader from '../shared/Loader';
import Button from '../shared/Button';
import config from '../../config';
import {
  DEFAULT_EVENT_KEY,
  NAVIGATION_DELAY_MS,
  SHARE_ERROR_MESSAGES,
  SHARE_SUCCESS_MESSAGES,
  SHARE_WARNING_MESSAGES
} from '../../constants/shareBasketConstants';

const SharedBasketPage = () => {
  const { shareToken } = useParams();
  const navigate = useNavigate();
  const { showError, showSuccess } = useToast();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [sharedBasket, setSharedBasket] = useState(null);
  const [products, setProducts] = useState([]);
  const [addingToCart, setAddingToCart] = useState(false);

  const fetchSharedBasket = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await api.get(CART_SHARED_BY_TOKEN(shareToken));

      if (!response.ok) {
        if (response.status === 410) {
          setError('expired');
          showError(SHARE_ERROR_MESSAGES.EXPIRED_LINK);
          setTimeout(() => navigate('/'), 3000);
          return;
        }
        if (response.status === 404) {
          setError('not-found');
          showError(SHARE_ERROR_MESSAGES.LINK_NOT_FOUND);
          setTimeout(() => navigate('/'), 3000);
          return;
        }
        throw new Error('Failed to load shared basket');
      }

      const data = await response.json();
      const cartSnapshot = data.cartSnapshot;

      if (!cartSnapshot || !cartSnapshot.lineItems) {
        throw new Error('Invalid cart snapshot structure');
      }

      // Extract product IDs from line items
      const productIds = cartSnapshot.lineItems.map(item => item.productId);

      // Fetch customer groups to map delegate rate names to IDs
      let customerGroupMap = {};
      try {
        const cgRes = await api.get(CUSTOMER_GROUPS);

        if (cgRes.ok) {
          const cgData = await cgRes.json();
          // Map customer group name to full object
          (cgData.results || cgData).forEach(cg => {
            const name = typeof cg.name === 'object' ? cg.name[config.locale] || cg.name['en-US'] : cg.name;
            customerGroupMap[name] = cg;
          });
        }
      } catch (err) {
        console.warn('Failed to fetch customer groups:', err);
      }

      // Fetch LIVE product data with current prices
      const productPromises = productIds.map(async (productId) => {
        try {
          const productRes = await api.get(PRODUCTS_BY_ID(productId), {
            expand: 'masterData.current.masterVariant.prices[*].discounted.discount',
          });

          if (!productRes.ok) throw new Error(`Failed to fetch product: ${productRes.status}`);
          return await productRes.json();
        } catch (err) {
          console.error(`Error fetching product ${productId}:`, err);
          return null;
        }
      });

      const fetchedProducts = await Promise.all(productPromises);
      const validProducts = fetchedProducts.filter(p => p !== null);

      // Check if any products are missing
      const missingProducts = productIds.length - validProducts.length;
      if (missingProducts > 0) {
        console.warn(`${missingProducts} product(s) could not be loaded`);
        if (validProducts.length === 0) {
          setError('no-products');
          showError(SHARE_ERROR_MESSAGES.PRODUCTS_UNAVAILABLE);
          setTimeout(() => navigate('/'), 3000);
          return;
        }
        showError(SHARE_WARNING_MESSAGES.SOME_PRODUCTS_MISSING(missingProducts));
      }

      // Map products by ID for easy lookup
      const productMap = {};
      validProducts.forEach(product => {
        productMap[product.id] = product;
      });

      setProducts(validProducts);
      setSharedBasket({ ...cartSnapshot, productMap, customerGroupMap });

    } catch (err) {
      console.error('Error fetching shared basket:', err);
      setError('general');
      showError(SHARE_ERROR_MESSAGES.ADD_TO_CART_FAILED);
      setTimeout(() => navigate('/'), 3000);
    } finally {
      setLoading(false);
    }
  }, [shareToken, showError, navigate]);

  useEffect(() => {
    if (shareToken) {
      fetchSharedBasket();
    }
  }, [shareToken, fetchSharedBasket]);

  const handleAddToCart = async () => {
    try {
      setAddingToCart(true);

      const typeId = process.env.REACT_APP_LINE_ITEM_TYPE_ID;

      if (!typeId) {
        console.error('Missing REACT_APP_LINE_ITEM_TYPE_ID environment variable');
        showError(SHARE_ERROR_MESSAGES.CONFIG_ERROR);
        setAddingToCart(false);
        return;
      }

      const itemsToBatch = [];

      // Build line items from snapshot with LIVE prices
      sharedBasket.lineItems.forEach(snapshotItem => {
        const product = sharedBasket.productMap[snapshotItem.productId];
        if (!product) {
          console.warn(`Product ${snapshotItem.productId} not found`);
          return;
        }

        const variant = product.masterData.current.masterVariant;

        // Get current price based on delegate rate (customer group)
        const delegateRate = snapshotItem.customFields?.['delegate-rate'];
        let priceObj = null;

        // If delegate rate is specified, find matching customer group price
        if (delegateRate && sharedBasket.customerGroupMap) {
          const customerGroup = sharedBasket.customerGroupMap[delegateRate];
          if (customerGroup) {
            // Find price for this customer group
            priceObj = variant.prices?.find(p => p.customerGroup?.id === customerGroup.id);
          }
        }

        // Fallback to first price if no customer group match
        if (!priceObj) {
          priceObj = variant.prices?.[0];
        }

        const currentPrice = priceObj?.discounted?.value?.centAmount || priceObj?.value?.centAmount || 0;
        const currencyCode = priceObj?.value?.currencyCode || sharedBasket.currency;

        // Preserve custom fields from snapshot (delegate rate, selected option, etc.)
        const customFields = snapshotItem.customFields || {};

        const custom = {
          type: { typeId: 'type', id: typeId },
          fields: customFields
        };

        itemsToBatch.push({
          productId: product.id,
          variantId: variant.id,
          quantity: snapshotItem.quantity,
          externalPrice: {
            centAmount: currentPrice,
            currencyCode: currencyCode
          },
          custom: custom
        });
      });

      if (itemsToBatch.length === 0) {
        showError(SHARE_ERROR_MESSAGES.NO_VALID_ITEMS);
        return;
      }

      // Add all items to cart
      await cartService.addItemsToCart(itemsToBatch);

      showSuccess(
        SHARE_SUCCESS_MESSAGES.ITEMS_ADDED,
        SHARE_SUCCESS_MESSAGES.ITEMS_ADDED_DESC
      );

      // Navigate to cart page - extract event key dynamically or use default
      const urlParams = new URLSearchParams(window.location.search);
      const eventKey = urlParams.get('event') || DEFAULT_EVENT_KEY;

      setTimeout(() => {
        navigate(`/${eventKey}/cart`);
      }, NAVIGATION_DELAY_MS);

    } catch (err) {
      console.error('Error adding to cart:', err);

      // Provide specific error messages
      if (err.message && err.message.includes('Configuration error')) {
        // Already handled
      } else if (err.message && err.message.includes('network')) {
        showError(SHARE_ERROR_MESSAGES.NETWORK_ERROR);
      } else {
        showError(SHARE_ERROR_MESSAGES.ADD_TO_CART_FAILED);
      }
    } finally {
      setAddingToCart(false);
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center" style={{ minHeight: 'calc(100vh - 160px)' }}>
        <Loader text="Loading shared basket..." fullScreen={true} />
      </div>
    );
  }

  // Error states
  if (error) {
    let errorMessage = SHARE_ERROR_MESSAGES.ADD_TO_CART_FAILED;
    if (error === 'expired') errorMessage = SHARE_ERROR_MESSAGES.EXPIRED_LINK;
    if (error === 'not-found') errorMessage = SHARE_ERROR_MESSAGES.LINK_NOT_FOUND;
    if (error === 'no-products') errorMessage = SHARE_ERROR_MESSAGES.PRODUCTS_UNAVAILABLE;
    if (error === 'no-products') errorMessage = 'Products are no longer available';

    return (
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-md mx-auto text-center">
          <div className="text-6xl mb-4">?</div>
          <h1 className="text-3xl font-bold text-gray-900 mb-4">{errorMessage}</h1>
          <p className="text-gray-600 mb-8">Redirecting you to the home page...</p>
        </div>
      </div>
    );
  }

  // Render shared basket
  const formatPrice = (centAmount, currencyCode) => {
    const formatter = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currencyCode || 'USD',
      maximumFractionDigits: 0
    });
    return formatter.format(centAmount / 100);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      {/* Header */}
      <div className="mb-8">
        <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mb-6">
          <p className="text-sm text-blue-700">
            <strong>Note:</strong> Prices shown are current and may differ from when this basket was shared.
          </p>
        </div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Shared Basket</h1>
        <p className="text-gray-600">Review the items below and add them to your basket to proceed with checkout.</p>
      </div>

      {/* Line Items */}
      <div className="bg-white border border-gray-200 rounded-lg divide-y divide-gray-200 mb-6">
        {sharedBasket.lineItems.map((item, index) => {
          const product = sharedBasket.productMap[item.productId];
          if (!product) return null;

          const masterData = product.masterData.current;
          const variant = masterData.masterVariant;
          const productName = masterData.name[config.locale] || masterData.name['en-US'] || Object.values(masterData.name)[0];

          // Get current price based on delegate rate (customer group)
          const delegateRate = item.customFields?.['delegate-rate'];
          let priceObj = null;

          // If delegate rate is specified, find matching customer group price
          if (delegateRate && sharedBasket.customerGroupMap) {
            const customerGroup = sharedBasket.customerGroupMap[delegateRate];
            if (customerGroup) {
              // Find price for this customer group
              priceObj = variant.prices?.find(p => p.customerGroup?.id === customerGroup.id);
            }
          }

          // Fallback to first price if no customer group match
          if (!priceObj) {
            priceObj = variant.prices?.[0];
          }

          const currentPrice = priceObj?.discounted?.value?.centAmount || priceObj?.value?.centAmount || 0;
          const currencyCode = priceObj?.value?.currencyCode || sharedBasket.currency;
          const hasDiscount = !!priceObj?.discounted;
          const originalPrice = hasDiscount ? priceObj.value.centAmount : null;

          // Get attributes
          const attributes = variant.attributes || [];
          const startDateAttr = attributes.find(a => a.name === 'pass-validity-start-date');
          const endDateAttr = attributes.find(a => a.name === 'pass-validity-end-date');

          return (
            <div key={`${item.productId}-${index}`} className="p-6">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-1">{productName}</h3>

                  {(startDateAttr?.value || endDateAttr?.value) && (
                    <p className="text-sm text-gray-600 mb-2">
                      {formatDate(startDateAttr?.value)} - {formatDate(endDateAttr?.value)}
                    </p>
                  )}

                  <div className="text-sm text-gray-500">
                    Quantity: {item.quantity}
                  </div>

                  {item.customFields?.['delegate-rate'] && (
                    <div className="text-xs text-gray-500 mt-1">
                      Attendee Type: {item.customFields['delegate-rate']}
                    </div>
                  )}

                  {item.customFields?.['selected-option'] && (
                    <div className="text-xs text-gray-500">
                      Selected Option: {item.customFields['selected-option']}
                    </div>
                  )}
                </div>

                <div className="text-right ml-4">
                  <div className="text-lg font-semibold text-gray-900">
                    {formatPrice(currentPrice * item.quantity, currencyCode)}
                  </div>
                  {hasDiscount && (
                    <div className="text-sm text-gray-500 line-through">
                      {formatPrice(originalPrice * item.quantity, currencyCode)}
                    </div>
                  )}
                  <div className="text-xs text-gray-500 mt-1">
                    {formatPrice(currentPrice, currencyCode)} each
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Action Buttons */}
      <div className="flex justify-between items-center">
        <Button
          onClick={() => navigate('/')}
          className="px-6 py-3 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50"
        >
          Back to Home
        </Button>

        <Button
          onClick={handleAddToCart}
          disabled={addingToCart}
          className="px-8 py-3 bg-black text-white rounded-md hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {addingToCart ? 'Adding to Basket...' : 'Add to Basket'}
        </Button>
      </div>
    </div>
  );
};

export default SharedBasketPage;
