import { useEffect, useState, useContext } from 'react';
import { emitCartUpdate, subscribeToCartUpdates } from '../../util/cartUtil';
import { groupLineItemsByAssociation } from '../../util/lineItemGrouping.js';
import { cartService } from '../../services/cartService';
import * as api from '../../core/api';
import { CART_ACTIONS } from '../../constants/api';
import { useNavigate, useParams } from "react-router-dom";
import authService from '../../services/authService';
import { useToast } from '../shared/ToastContext';
import './cart-page.css';
import OrderSummary from './basket/order-summary/BasketOrderSummary';
import AppContext from '../../appContext';
import BasketItem from './basket/BasketItem';
import config from '../../config';
import ShareBasketModal from '../share-basket/ShareBasketModal';
import { SHARE_SUCCESS_MESSAGES } from '../../constants/shareBasketConstants';
import {
  DELEGATE_RATE_TO_CUSTOMER_GROUP,
  DEFAULT_CUSTOMER_GROUP_ID
} from '../../constants/cartConstants';

import Loader from '../shared/Loader';
import EventContext from '../../context/EventContext';
import CartEmptyState from './CartEmptyState';
import CartHeader from './CartHeader';
import { getTotalDiscountAmount, getDelegateRateToggles } from './cartPageHelpers';
import { useCartPageMetadata } from './useCartPageMetadata';
import { useCartPageShare } from './useCartPageShare';

const CartPage = props => {
  const { showSuccess, showError } = useToast();
  let { eventKey } = useParams();
  if (!eventKey || eventKey === 'undefined' || eventKey === 'null') {
    eventKey = 'event-sfr-west-2026';
  }
  let [cart, setCart] = useState(null);
  let [fetched, setFetched] = useState(false);
  let [isUpdating, setIsUpdating] = useState(false);

  const { productMetadata, availableAddOns, metadataLoaded } = useCartPageMetadata(cart, config);
  const {
    isShareModalOpen,
    openShareModal,
    closeShareModal,
    handleShareSubmit,
    handleShareError,
  } = useCartPageShare({ cart, showError });

  const [context] = useContext(AppContext);
  const { customerGroups } = useContext(EventContext);
  const navigate = useNavigate();

  /**
   * Find the correct price for a line item based on its customer group
   * IMPORTANT: Always returns a valid price to never block user checkout journey
   * 
   * @param {Array} prices - Array of prices from variant
   * @param {string} delegateRate - Customer group rate from custom field (fallback)
   * @param {object} lineItemPrice - The current line item price object (preferred source)
   * @returns {object} The matched price object (guaranteed to return a valid price)
   */

  // Always resolve display currency from context first, then session storage, then cart data
  const resolveCurrency = (cartOverride) =>
    context?.currency || sessionStorage.getItem('currency') || cartOverride?.totalPrice?.currencyCode || 'USD';

  useEffect(() => {
    // Sync cartId from localStorage into sessionStorage if needed
    const sessionCartId = sessionStorage.getItem('cartId');
    const localCartId = localStorage.getItem('cartId');
    if (!sessionCartId && localCartId) {
      sessionStorage.setItem('cartId', localCartId);
    }

    getCurrentCart();

    // Subscribe to cart update events (from minibasket, etc.)
    const unsubscribe = subscribeToCartUpdates((updatedCart) => {
      if (updatedCart === null) {
        // Cart was explicitly deleted, clear the state
        setCart(null);
        return;
      }

      if (updatedCart) {
        // Check if cart is empty (no line items)
        if (!updatedCart.lineItems || updatedCart.lineItems.length === 0) {
          // Cart is empty, clear the state immediately
          setCart(null);
          return;
        }

        // Process the cart through cartService to get grouped items
        const processCart = async () => {
          const processedCart = await cartService.fetchActiveCart();
          if (processedCart) {
            setCart(processedCart);
          } else {
            // If cartService returns null (e.g., cartId removed from storage), clear the state
            setCart(null);
          }
        };
        processCart();
      }
    });

    return () => unsubscribe();
  }, []); // Only run once on mount

  // Price sync: Check for price changes on cart load
  useEffect(() => {
    const syncPrices = async () => {
      if (!cart || !cart.id) return;

      try {
        const result = await cartService.syncCartPrices(cart.id);

        if (result.priceChanges && result.priceChanges.length > 0) {
          showSuccess('Basket updated - Prices have been updated to reflect current rates');

          // Refresh cart to show updated prices
          const updatedCart = await cartService.fetchActiveCart();
          if (updatedCart) {
            setCart(updatedCart);
          }
        }
      } catch (error) {
        // Silently fail - don't disrupt user experience
      }
    };

    syncPrices();
  }, [cart?.id]); // Run when cart.id changes (initial load)

  // Whenever we successfully have a cart, keep its id in localStorage as well
  useEffect(() => {
    if (cart && cart.id) {
      localStorage.setItem('cartId', cart.id);
    }
  }, [cart]);

  const getCurrentCart = async (force = false) => {
    if (fetched && !force) return cart;
    try {
      const freshCart = await cartService.fetchActiveCart();
      if (freshCart) {
        setCart(freshCart);
        // Emit cart update event so minibasket and other listeners can react
        emitCartUpdate(freshCart);
      }
      setFetched(true);
      return freshCart;
    } catch (error) {
      console.error('Error fetching cart:', error);
      setFetched(false);
      return null;
    }
  }

  // Show loader while fetching initial cart OR metadata is loading for existing items
  // Only show initial loader if we have a local cartId (implying potentially items)
  const hasLocalCart = !!(sessionStorage.getItem('cartId') || localStorage.getItem('cartId'));
  if ((!cart && !fetched && hasLocalCart) || (cart?.lineItems?.length > 0 && !metadataLoaded)) {
    return (
      <div className="cart-container flex items-center justify-center" style={{ minHeight: 'calc(100vh - 160px)' }}>
        <Loader text="Loading basket..." fullScreen={true} />
      </div>
    );
  }

  if (!cart || !cart.lineItems || cart.lineItems.length === 0) {
    const pingToken = sessionStorage.getItem('ping_access_token');
    const isLoggedIn = context?.loggedIn || !!pingToken;
    const handleLogin = async () => {
      const currentPath = window.location.pathname + window.location.search;
      localStorage.setItem('postLoginRedirect', currentPath);
      const url = await authService.getLoginUrl();
      window.location.href = url;
    };
    return (
      <CartEmptyState eventKey={eventKey} isLoggedIn={!!isLoggedIn} onLogin={handleLogin} />
    );
  }

  const totalDiscounts = getTotalDiscountAmount(cart, resolveCurrency(cart));
  const totalItems = cart.lineItems?.reduce((sum, item) => sum + item.quantity, 0) || 0;

  const updateCartAndRefresh = async (action) => {
    if (isUpdating) {
      // console.log('Update already in progress, skipping...');
      return;
    }

    try {
      setIsUpdating(true);
      // We use cartService.updateQuantity if it's a quantity change for a group
      // But this helper is generic. For now, let's keep it wrapping cartService.update
      // Actually, cartService.updateQuantity handles the group logic.
      // But this function receives a raw 'action'.
      // If we are calling this from increment/decrement, we should change those handlers instead.

      // Let's rely on lower-level handlers to call specific service methods.
      // Or map actions here.
      // For now, let's use cartService.updateQuantity or removeItem directly in handlers
      // and remove this generic wrapper's direct updateCart reliance if possible,
      // OR assume action is a standard CT action and pass to cartUtil via service?
      // cartService doesn't expose raw updateCart. Let's stick to service methods in handlers.
      // But for simple "refresh", we just need getCurrentCart.

      // DEPRECATED usage here, we will refactor handlers.
    } catch (error) {
      // ...
    } finally {
      setIsUpdating(false);
    }
  }

  const incrementQuantity = async (group) => {
    if (isUpdating) {
      return;
    }
    try {
      setIsUpdating(true);
      const currentQty = group.mainItem?.quantity || 1;
      await cartService.updateQuantity(group, currentQty + 1, cart);
    } finally {
      setIsUpdating(false);
    }
  }

  const decrementQuantity = async (group) => {
    if (isUpdating) {
      return;
    }
    try {
      setIsUpdating(true);
      const currentQty = group.mainItem?.quantity || 1;
      if (currentQty > 1) {
        await cartService.updateQuantity(group, currentQty - 1, cart);
      } else {
        await cartService.removeItem(group, cart);
      }
    } finally {
      setIsUpdating(false);
    }
  }

  const addDiscountCode = async () => {
    // Promotional codes moved to Checkout page
    // This function is intentionally left blank to avoid duplicate UI
  }

  const deleteCart = async () => {
    let existingCart = await getCurrentCart();
    sessionStorage.removeItem('cartId');
    localStorage.removeItem('cartId');
    setCart(null);
    emitCartUpdate(null);
    if (existingCart) {
      try {
        await api.post(CART_ACTIONS, {
          action: 'deleteCart',
          cartId: existingCart.id,
          version: existingCart.version,
        });
      } catch (err) {
        console.warn('Failed to delete cart on backend:', err);
      }
    }
  }

  const checkout = async () => {
    // Validate cart exists
    if (!cart || !cart.id) {
      showError('Cart not found. Please refresh the page.');
      return;
    }

    // Check authentication before syncing prices (optimization)
    const pingToken = sessionStorage.getItem('ping_access_token');
    const isLoggedIn = context?.loggedIn || !!pingToken;

    if (!isLoggedIn) {
      // Store the redirect path so user is redirected back to checkout after login
      const redirectPath = `/${eventKey}/checkout`;
      localStorage.setItem('postLoginRedirect', redirectPath);
      // Redirect to account page for login with fallback param
      navigate(`/${eventKey}/account?returnUrl=${encodeURIComponent(redirectPath)}`);
      return;
    }

    // Sync prices before checkout (defense in depth - also synced on cart load)
    setIsUpdating(true);

    try {
      const result = await cartService.syncCartPrices(cart.id);

      if (result.priceChanges && result.priceChanges.length > 0) {
        // Prices changed - block navigation and refresh cart
        showSuccess('Prices have been updated in your basket. Please review before proceeding.');

        const updatedCart = await cartService.fetchActiveCart();
        if (updatedCart) {
          setCart(updatedCart);
        }

        setIsUpdating(false);
        return;
      }

      // No changes - proceed to checkout
      setIsUpdating(false);
      navigate(`/${eventKey}/checkout`);

    } catch (error) {
      console.error('[CartPage] Price sync error:', error);
      showError('Unable to verify prices. Please try again.');
      setIsUpdating(false);
    }
  }

  const discountCodes = cart.discountCodes
    ? cart.discountCodes.map(dc => `${dc.discountCode.obj.code} (${dc.state === "MatchesCart" ? "Applied" : "Not Applied"})`).join(', ')
    : '';

  const getDelegateRateTogglesForItem = (delegateRateName) =>
    getDelegateRateToggles(delegateRateName, customerGroups, config.locale);

  return (
    <>
      <div className="cart-container">
        <div className="cart-content-wrapper">
          <div>
            <CartHeader eventKey={eventKey} linkText="Add more passes" />
            <div className="line-items-panel">
              {(() => {
                // Use groupedItems from cartService
                const groupedItems = cart.groupedItems || [];

                const getProductName = (lineItem) => {
                  return lineItem.name && typeof lineItem.name === 'object'
                    ? (lineItem.name[config.locale] || lineItem.name['en-US'] || lineItem.name['en-GB'] || Object.values(lineItem.name)[0])
                    : lineItem.name || 'Product';
                };

                return (
                  <div className="cart-items-list">
                    {groupedItems.map((group, index) => {
                      const lineItem = group.mainItem;
                      // Fallback if mainItem is missing (shouldn't happen with correct grouping)
                      if (!lineItem) return null;

                      // Display Add-ons: From the group's add-on list
                      const allocatedAddOns = group.addOns.map(addonItem => {
                        const productName = getProductName(addonItem);
                        // Calculate unit price for display
                        // CartView items have 'price' as number (cents)
                        let unitPrice = 0;
                        if (typeof addonItem.price === 'number') {
                          unitPrice = addonItem.price / 100;
                        } else if (addonItem.price?.value?.centAmount) {
                          unitPrice = addonItem.price.value.centAmount / 100;
                        }
                        return {
                          id: addonItem.productId, // Use productId for easier checking
                          name: productName,
                          price: unitPrice
                        };
                      });

                      // Available Add-ons lookup
                      const productAddOnIds = availableAddOns.productAddOnsMap[lineItem.productId] || [];
                      const { products } = availableAddOns;
                      const lineItemAvailableAddOns = products.filter(addon => productAddOnIds.includes(addon.id));

                      const productName = getProductName(lineItem);
                      const metadata = productMetadata[lineItem.productId] || {};

                      // Check if this is the first pass in its delegate rate group
                      const shouldShowDelegateLabel = group.showDelegateRateLabel &&
                        lineItem.custom?.fields?.['delegate-rate'] &&
                        lineItem.custom.fields['delegate-rate'].trim() !== '';

                      const startVal = metadata.startDate || lineItem.variant?.attributes?.find(a => a.name === 'pass-validity-start-date' || a.name === 'passValidityStartDate')?.value || lineItem.variant?.attributes?.find(a => a.name === 'event-start-date' || a.name === 'eventStartDate')?.value;
                      const endVal = metadata.endDate || lineItem.variant?.attributes?.find(a => a.name === 'pass-validity-end-date' || a.name === 'passValidityEndDate')?.value || lineItem.variant?.attributes?.find(a => a.name === 'event-end-date' || a.name === 'eventEndDate')?.value;

                      const headerVenue = '';
                      const headerLocation = '';
                      const venueVal = (metadata.venue || metadata.location) ? (metadata.venue || '') : headerVenue;
                      const locationVal = (metadata.venue || metadata.location) ? (metadata.location || '') : headerLocation;

                      // Price logic: lineItem price (unit)
                      // Price logic: lineItem price (unit)
                      // Use values directly from Backend CartView
                      let itemPrice = 0;
                      if (lineItem.displayPrice) {
                        itemPrice = lineItem.displayPrice / 100;
                      } else if (lineItem.price) {
                        itemPrice = lineItem.price / 100;
                      }

                      // Original price for strikethrough
                      let itemOriginalPrice = lineItem.originalPrice ? (lineItem.originalPrice / 100) : null;
                      if (!itemOriginalPrice && productMetadata[lineItem.productId]?.originalPrice) {
                        itemOriginalPrice = productMetadata[lineItem.productId].originalPrice;
                      }

                      // Calculate Promo Props (Early Bird / Savings)
                      const marketingTag = metadata.marketingTag;
                      // Check both: if there's an actual discount OR if marketing tag says early bird
                      const hasDiscount = itemOriginalPrice && itemPrice < itemOriginalPrice;
                      const isEarlyBird = hasDiscount || marketingTag?.toLowerCase().includes('early bird');
                      let promoLabel = null;
                      let promoValue = null;

                      const discountObj = lineItem.price?.discounted?.discount?.obj;

                      if (discountObj) {
                        // USE 1: Get name from discount object
                        promoLabel = discountObj.name?.[config.locale] || discountObj.name?.['en-US'] || 'Promo';

                        // USE 2: Get absolute value from discount object
                        if (discountObj.value?.type === 'absolute' && discountObj.value.money?.length > 0) {
                          const currency = resolveCurrency(cart);
                          const moneyVal = discountObj.value.money.find(m => m.currencyCode === currency) || discountObj.value.money[0];
                          const formatter = new Intl.NumberFormat(context?.locale || 'en-US', { style: 'currency', currency: currency, maximumFractionDigits: 0 });

                          if (moneyVal) {
                            promoValue = `-${formatter.format(moneyVal.centAmount / 100)}`;
                          }
                        }
                      }

                      // Fallback: If no discount object (or relative), use calculation or metadata matching
                      if (!promoValue && (true)) { // Always check for matching price tier to calculate savings correctly
                        let derivedSaving = 0;

                        // Find the matching price tier from metadata
                        if (metadata.prices) {
                          const matchingPrice = metadata.prices.find(p => {
                            // Check if this price tier matches the current item price (either as base or discounted)
                            const pValue = (p.value?.centAmount || 0) / 100;
                            const pDiscounted = p.discounted ? (p.discounted.value?.centAmount || 0) / 100 : null;

                            // Loose equality for floating point safety
                            return Math.abs(pValue - itemPrice) < 0.01 || (pDiscounted !== null && Math.abs(pDiscounted - itemPrice) < 0.01);
                          });

                          if (matchingPrice) {
                            const pValue = (matchingPrice.value?.centAmount || 0) / 100;
                            const pDiscounted = matchingPrice.discounted ? (matchingPrice.discounted.value?.centAmount || 0) / 100 : null;

                            if (pDiscounted !== null && pValue > pDiscounted) {
                              derivedSaving = pValue - pDiscounted;
                            }
                          }
                        }

                        // Fallback to simple diff if we found nothing (e.g. ad-hoc price) but only if hasDiscount flag was true
                        if (derivedSaving === 0 && hasDiscount) {
                          derivedSaving = itemOriginalPrice - itemPrice;
                        }

                        const currencyCode = resolveCurrency(cart);
                        const formatter = new Intl.NumberFormat(context?.locale || 'en-US', { style: 'currency', currency: currencyCode, maximumFractionDigits: 0 });

                        if (derivedSaving > 0) {
                          promoValue = `-${formatter.format(derivedSaving)}`;
                          if (!promoLabel) promoLabel = 'Promo';
                        }
                      }

                      return (
                        <div
                          key={group.key || lineItem.id}
                          className={group.isLastInDelegateRate && !group.isLooseItem ? 'mb-6' : ''}
                        >
                          {shouldShowDelegateLabel && (
                            <div className="text-xs font-normal text-[#667085] leading-[1.5] tracking-[0px] mb-4 md:mb-6 mt-4 first:mt-0">
                              Attendee Type: {lineItem.custom.fields['delegate-rate']}
                            </div>
                          )}
                          <BasketItem
                            title={productName}
                            addOns={allocatedAddOns}
                            price={itemPrice}
                            originalPrice={itemOriginalPrice}
                            quantity={lineItem.quantity} // Group quantity (should be synced)
                            currency={resolveCurrency(cart)}
                            locale={context?.locale || 'en-US'}
                            promoLabel={promoLabel}
                            promoValue={promoValue}
                            onQuantityChange={(qty) => {
                              if (qty > lineItem.quantity) {
                                incrementQuantity(group);
                              } else if (qty < lineItem.quantity) {
                                decrementQuantity(group);
                              }
                            }}
                            onRemove={() => decrementQuantity(group)} // Decrease (handles remove if 1)
                            startDate={startVal}
                            endDate={endVal}
                            venue={venueVal}
                            location={locationVal}
                            rawOptions={metadata.rawOptions || []}
                            rawAddOns={lineItemAvailableAddOns}
                            selectedOption={(() => {
                              // Try new array format first
                              const optionsList = lineItem.custom?.fields?.['selected-options-list'];
                              if (optionsList && optionsList.length > 0) {
                                return optionsList.join(', ');
                              }
                              // Fallback to legacy single option
                              return metadata.selectedSession || lineItem.custom?.fields?.['selected-option'];
                            })()}
                            selectedOptions={(() => {
                              // Pass array for Modal state
                              const optionsList = lineItem.custom?.fields?.['selected-options-list'];
                              if (optionsList && optionsList.length > 0) return optionsList;
                              // Fallback: wrap legacy option in array
                              const legacy = metadata.selectedSession || lineItem.custom?.fields?.['selected-option'];
                              return legacy ? [legacy] : [];
                            })()}
                            isMultiOption={metadata.isMultiOption || false}
                            onOptionChange={() => { }}
                            selectedAddOns={{}}
                            onSelectionChange={() => { }}
                            lineItemId={lineItem.id}
                            productId={lineItem.productId}
                            attachedAddOnIds={group.addOns.map(a => a.productId)} // Pass IDs of attached add-on products
                            onConfigureAddOns={async (data) => {
                              try {
                                setIsUpdating(true);
                                // Get full product objects for selected IDs
                                const selectedProducts = lineItemAvailableAddOns.filter(p =>
                                  data.selectedAddOnIds.includes(p.id)
                                );

                                await cartService.configureAddOns(group, selectedProducts, lineItemAvailableAddOns, data.selectedOption, cart);
                                await getCurrentCart(true);

                                // Show success toast
                                showSuccess(SHARE_SUCCESS_MESSAGES.BASKET_UPDATED);
                              } catch (err) {
                                console.error('Error configuring add-ons:', err);
                              } finally {
                                setIsUpdating(false);
                              }
                            }}
                            showAddOns={getDelegateRateTogglesForItem(lineItem.custom?.fields?.['delegate-rate']).showAddOns}
                            showOptions={getDelegateRateTogglesForItem(lineItem.custom?.fields?.['delegate-rate']).showOptions}
                          />
                        </div>
                      );
                    })}

                  </div>
                );
              })()}
            </div>
          </div>

          <div className="order-summary-panel">
            {
              (() => {
                // compute subtotal using discounted line totals when available (fallback to unit price * qty)
                // Prefer user-selected currency (context/session), then cart currency
                const currency = resolveCurrency(cart);
                const subtotal = (cart.subtotal !== undefined && cart.subtotal !== null)
                  ? cart.subtotal
                  : (cart.lineItems ? cart.lineItems.reduce((acc, li) => {
                    const lineTotal = (li.totalPrice && (li.totalPrice.centAmount || li.totalPrice.value?.centAmount))
                      || ((li.price && li.price.value && li.price.value.centAmount ? li.price.value.centAmount : 0) * (li.quantity || 1));
                    return acc + lineTotal;
                  }, 0) : 0);
                const subtotalMoney = { centAmount: subtotal, currencyCode: currency };

                // Transform backend's groupedItems to match OrderSummary's expected structure
                const transformedLineItems = cart.groupedItems
                  ? cart.groupedItems.map(group => ({
                    productName: group.mainItem?.name || 'Unknown Product',
                    quantity: group.mainItem?.quantity || 0,
                    price: {
                      value: {
                        centAmount: group.passesSubtotal || group.passesTotal || 0, // Prefer Gross Total, fallback to Total (Net)
                        currencyCode: group.currency || currency
                      }
                    },
                    totalPrice: {
                      centAmount: group.groupSubtotal || group.passesSubtotal || group.passesTotal || group.totalPrice || 0,
                      currencyCode: group.currency || currency
                    },
                    addons: (group.addOns || []).map(addon => ({
                      name: addon.name,
                      price: {
                        centAmount: addon.price || 0, // Pass unit price, component will multiply by qty
                        currencyCode: addon.currency || currency
                      }
                    })),
                    custom: group.mainItem?.custom
                  }))
                  : groupLineItemsByAssociation(cart.lineItems, productMetadata, currency);

                return (
                  <div className={`relative z-10 ${isShareModalOpen ? 'hidden md:block' : ''}`}>
                    <OrderSummary
                      lineItems={transformedLineItems}
                      itemsCount={totalItems}
                      effectiveSubtotal={subtotalMoney}
                      onCheckout={checkout}
                      onShare={openShareModal}
                      shareButtonText="Share Your Basket"
                      onClear={deleteCart}
                      note="{+ tax and discount applied at checkout}"
                    />
                  </div>
                );
              })()}
          </div>
        </div>

        {/* Share Basket Modal */}
        <ShareBasketModal
          isOpen={isShareModalOpen}
          onClose={closeShareModal}
          basketData={cart}
          userDetails={{
            fullName: context?.user?.name || '',
            email: context?.user?.email || '',
          }}
          onShare={handleShareSubmit}
          onError={handleShareError}
        />
      </div >
    </>
  )
}

export default CartPage;