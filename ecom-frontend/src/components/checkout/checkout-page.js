import { useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getCart, updateCart, getProductStoreMap, isInvoicePaymentAvailable, getOrderById, updateOrderCustomFields, isCardPaymentFailureEligibleForInvoice } from '../../util/cartUtil';
import OrderService from '../../services/orderService';
import { groupLineItemsByAssociation } from '../../util/lineItemGrouping.js';
import { useToast } from '../shared/ToastContext';

import BillingDetails from '../billing-details/BillingDetails.jsx';
import BillingDetailsFilled from '../billing-details/BillingDetailsFilled.jsx';
import OrderSummary from './order-summary/order-summary';
import PaymentInputForm from '../payment-input-form/PaymentInputForm';
import './checkout-page.css';
import InvoicePaymentForm from './InvoicePaymentForm';
import EventContext from '../../context/EventContext';
import CardIcon from '../../assets/icons/payment-input-form/card.svg';
import { Elements } from '@stripe/react-stripe-js';
import * as api from '../../core/api';
import { PLACE_ORDER_INVOICE, CREATE_PAYMENT_INTENT } from '../../constants/api';

import { getStoreIcon } from './checkoutConstants';
import { getItemStoreKey } from './checkoutCartHelpers';
import CheckoutHeader from './CheckoutHeader';
import CheckoutErrorBanner from './CheckoutErrorBanner';
import {
  callTaxApiDirect,
  normalizeTaxResult,
  buildTaxedPriceActions,
  buildExactTaxRequest,
  fetchProductDescriptions,
} from './checkoutTax';
import { useCheckoutCart } from './useCheckoutCart';
import { useCheckoutStripe } from './useCheckoutStripe';
import { useCheckoutDiscounts } from './useCheckoutDiscounts';
import { getAppliedDiscountsForSummary, getTaxForSummary } from './checkoutSummaryHelpers';
import { validateAttendees, buildAttendeeSplitActions } from './checkoutAttendeeHelpers';






const CheckoutPage = () => {
  const navigate = useNavigate();
  const { eventKey } = useParams();
  const { showSuccess, showError } = useToast();
  const { eventData, refetchEventData } = useContext(EventContext);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [processingPayLater, setProcessingPayLater] = useState(false);
  const [error, setError] = useState(null);
  const [clientSecret, setClientSecret] = useState(null);
  const [piId, setPiId] = useState(null);
  const [cardPaymentFailed, setCardPaymentFailed] = useState(false);

  // Address & Tax states
  const [taxSummary, setTaxSummary] = useState(null);
  const [address, setAddress] = useState(null);
  const [addressSaved, setAddressSaved] = useState(false);

  // Billing details states
  const [showBillingForm, setShowBillingForm] = useState(true);
  const [savedBillingData, setSavedBillingData] = useState(null);

  // ATTENDEES state - maps lineItemId -> array of attendee objects
  const [attendeesData, setAttendeesData] = useState({});
  const [attendeeFormErrors, setAttendeeFormErrors] = useState({});

  // Discount code state (owned by page so it can be passed to useCheckoutCart and useCheckoutDiscounts)
  const [discountError, setDiscountError] = useState(null);

  // Terms & Conditions state
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showTermsError, setShowTermsError] = useState(false);

  // Payment Method State
  const [paymentMethod, setPaymentMethod] = useState('card');

  const {
    cart,
    loading,
    error: cartError,
    setCart,
    setError: setCartError,
    setLoading: setInternalLoading,
    loadCart,
    validateCartDiscounts,
  } = useCheckoutCart({
    navigate,
    eventKey,
    setClientSecret,
    setPiId,
    setDiscountError,
    showToast: showSuccess,
  });

  const setLoading = setInternalLoading;

  const displayError = error || cartError;

  const currency = sessionStorage.getItem('currency') || 'USD';

  const { stripePromise, elementsOptions } = useCheckoutStripe(clientSecret);

  const {
    applyingDiscount,
    handleApplyDiscount,
    handleRemoveDiscount,
  } = useCheckoutDiscounts({
    updateCart,
    getCart,
    setCart,
    setDiscountError,
    setClientSecret,
    setPiId,
    setTaxSummary,
    setError,
  });

  useEffect(() => {
    loadCart();
    if (refetchEventData) {
      refetchEventData();
    }
  }, []);

  // Derived state: Calculate store breakdown automatically when cart changes
  const storeBreakdown = useMemo(() => {
    if (!cart || !cart.lineItems) return {};
    const breakdown = {};
    cart.lineItems.forEach(item => {
      const storeKey = getItemStoreKey(item, cart);
      if (!breakdown[storeKey]) {
        breakdown[storeKey] = {
          items: [],
          total: 0
        };
      }
      breakdown[storeKey].items.push(item);
      // Use backend provided totalPrice
      breakdown[storeKey].total += (item.totalPrice?.centAmount || item.totalPrice || 0);
    });
    return breakdown;
  }, [cart]);

  // Transform line items to group add-ons with their parent products
  const transformedLineItems = useMemo(() => {
    if (!cart || !cart.lineItems) return [];

    // Merge priceData from taxSummary if available
    let itemsToProcess = cart.lineItems;
    if (taxSummary && taxSummary.lineItems && taxSummary.lineItems.length === cart.lineItems.length) {
      itemsToProcess = cart.lineItems.map((item, idx) => {
        const taxItem = taxSummary.lineItems[idx];
        // Ensure we only merge if it matches (or just trust index)
        // User JSON shows lineReference 1..N matching cart order usually.
        return {
          ...item,
          priceData: taxItem?.priceData || item.priceData // prioritize tax API data
        };
      });
    }

    // Use backend's groupedItems if available (correctly handles multi-buy discount splits)
    // Transform to match the structure expected by LineItemsPreview
    if (cart.groupedItems) {
      // Create priceData map for easier lookup
      const priceDataMap = {};
      if (taxSummary && taxSummary.lineItems && cart.lineItems) {
        cart.lineItems.forEach((item, idx) => {
          const taxVal = taxSummary.lineItems[idx];
          if (taxVal && taxVal.priceData) {
            priceDataMap[item.id] = taxVal.priceData;
          }
        });
      }

      return cart.groupedItems.map(group => ({
        id: group.mainItem?.id,
        productId: group.mainItem?.productId,
        name: typeof group.mainItem?.name === 'string'
          ? { 'en-US': group.mainItem.name }  // Wrap string in locale object
          : group.mainItem?.name,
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
        custom: group.mainItem?.custom,
        priceData: group.mainItem ? priceDataMap[group.mainItem.id] : undefined,
        addons: (group.addOns || []).map(addon => ({
          name: addon.name,
          price: {
            centAmount: addon.price || 0, // Pass unit price, component will multiply by qty
            currencyCode: addon.currency || currency
          },
          priceData: priceDataMap[addon.id]
        }))
      }));
    }

    // Fallback to frontend grouping
    return groupLineItemsByAssociation(itemsToProcess, {}, currency);
  }, [cart, currency, taxSummary]);

  // ecom-ui loadCart
  // const loadCart = async () => {
  //   try {
  //     setLoading(true);
  //     const cartData = await getCart();

  //     if (!cartData || !cartData.lineItems || cartData.lineItems.length === 0) {
  //       navigate('/cart');
  //       return;
  //     }

  //     setCart(cartData);

  //   } catch (err) {
  //     console.error('Error loading cart:', err);
  //     setError('Failed to load cart');
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  // ---------- COMMON CART TOTALS HELPER ----------
  // ---------- COMMON CART TOTALS HELPER ----------


  // ---------- ADDRESS SAVE HANDLER ----------
  const handleAddressSave = async (formData, overrideCart = null) => {
    setLoading(true);
    setError(null);
    try {
      // Since we're collecting billing address, use formData as billing address
      // Shipping address can be same as billing for digital/event products
      const billingAddr = formData.billingAddress || formData;
      const shippingAddr = formData.shippingAddress || formData; // Use billing as shipping if not provided

      // console.log('shippingAddr:', shippingAddr);
      // console.log('billingAddr:', billingAddr);

      // Get customer email and profile ID from ping user info or localStorage
      let customerEmail = null;
      let userProfileId = null;
      let userFirstName = null;
      let userLastName = null;
      const pingUserStr = sessionStorage.getItem('ping_user_info') || localStorage.getItem('ping_user_info');

      if (pingUserStr) {
        try {
          const userInfo = JSON.parse(pingUserStr);
          customerEmail = userInfo.email;
          userProfileId = userInfo.user_profile_id || userInfo.sub; // Try 'sub' as fallback
          userFirstName = userInfo.given_name;
          userLastName = userInfo.family_name;
        } catch (e) {
          console.warn('Failed to parse user info:', e);
        }
      }
      if (!customerEmail) {
        customerEmail = localStorage.getItem('ping_email');
      }

      // Step 1: Get current cart (use overrideCart to avoid fetching stale data)
      const currentCart = overrideCart || await getCart();
      if (!currentCart) throw new Error('Failed to retrieve cart');

      // Step 2: Critical - Sync prices BEFORE tax calculation
      // This ensures we're calculating tax on accurate, up-to-date prices
      // If prices changed, we redirect to cart for user review
      const cartService = (await import('../../services/cartService')).cartService;


      try {
        const syncResult = await cartService.syncCartPrices(currentCart.id);

        if (syncResult.priceChanges && syncResult.priceChanges.length > 0) {
          // Prices changed - notify user and redirect to cart for review
          showSuccess('Prices have been updated. Please review your cart.');

          setLoading(false);

          // Navigate back to cart page after brief delay for toast visibility
          setTimeout(() => {
            navigate(`/${eventKey}/cart`);
          }, 1500);

          // Throw controlled error to prevent further processing
          throw new Error('PRICE_CHANGED');
        }
      } catch (syncError) {
        // If it's our controlled price change error, re-throw to caller
        if (syncError.message === 'PRICE_CHANGED') {
          throw syncError;
        }

        // Otherwise it's a real sync error - notify user and block
        showError('Unable to verify prices. Please try again.');
        setLoading(false);
        throw syncError;
      }

      // Step 3: Store addresses in local state (avoid CT validation before tax is applied)
      setAddress(formData);
      setAddressSaved(true);

      // Step 3: Calculate tax from custom API using form addresses
      try {
        // Use formData as billing address (what user entered)
        const billingAddrInput = billingAddr;
        const shippingAddrInput = shippingAddr;

        // Fetch product descriptions for tax request
        const productDescriptions = await fetchProductDescriptions(currentCart);

        const taxBody = buildExactTaxRequest(currentCart, billingAddrInput, shippingAddrInput, productDescriptions, userProfileId);
        // console.log('Custom tax API request body:', JSON.stringify(taxBody, null, 2));
        const taxResult = await callTaxApiDirect(taxBody);
        // console.log('Tax result from custom API:', taxResult);

        const normalized = normalizeTaxResult(taxResult, currentCart);
        // console.log('Normalized tax summary:', normalized);

        // Step 4: Send addresses + customer email + tax together to commercetools
        const combinedActions = [];

        // FIRST: Change tax mode to 'External' if not already
        if (currentCart.taxMode !== 'External') {
          combinedActions.push({ action: 'changeTaxMode', taxMode: 'External' });
        }

        // Add customer email if available
        if (customerEmail) {
          combinedActions.push({ action: 'setCustomerEmail', email: customerEmail });
        }

        // Add tax for each line item BEFORE setting addresses
        // Pass the billing address country (or shipping) as preferred country for tax rate
        const taxActions = buildTaxedPriceActions(normalized, currentCart, billingAddr.country || shippingAddr.country);
        if (taxActions.length > 0) combinedActions.push(...taxActions);

        // Then add addresses (after tax is set)
        combinedActions.push(
          {
            action: 'setBillingAddress',
            address: {
              firstName: billingAddr.firstName || userFirstName,
              lastName: billingAddr.lastName || userLastName,
              streetName: billingAddr.streetName,
              streetNumber: billingAddr.houseNumber,
              city: billingAddr.city,
              postalCode: billingAddr.postalCode,
              country: billingAddr.country,
              state: billingAddr.state || undefined,
              phone: billingAddr.phone || undefined,
              company: billingAddr.company || undefined,
              custom: {
                type: {
                  key: 'address-additional-fields',
                  typeId: 'type',
                },
                fields: {
                  countryName: billingAddr.countryName,
                  stateCode: '',
                  taxNumber: billingAddr.taxNumber || ' ',
                  userProfileId: userProfileId,
                },
              },
            },
          },
          {
            action: 'setShippingAddress',
            address: {
              firstName: shippingAddr.firstName || userFirstName,
              lastName: shippingAddr.lastName || userLastName,
              streetName: shippingAddr.streetName,
              streetNumber: shippingAddr.houseNumber,
              city: shippingAddr.city,
              postalCode: shippingAddr.postalCode,
              country: shippingAddr.country,
              state: shippingAddr.state || undefined,
              phone: shippingAddr.phone || undefined,
              company: shippingAddr.company || undefined,
              custom: {
                type: {
                  key: 'address-additional-fields',
                  typeId: 'type',
                },
                fields: {
                  countryName: shippingAddr.countryName,
                  stateCode: '',
                  taxNumber: shippingAddr.taxNumber || ' ',
                  userProfileId: userProfileId,
                },
              },
            },
          }
        );

        // console.log('Combined actions (tax + addresses):', JSON.stringify(combinedActions, null, 2));
        try {
          const updatedCart = await updateCart(combinedActions);
          if (updatedCart) {
            setCart(updatedCart);
            // console.log('Cart successfully updated with tax and addresses');
            // console.log('Tax Rate:', normalized.taxRate * 100 + '%');
            // console.log('Tax Amount:', normalized.taxAmount);
          }
        } catch (updateErr) {
          console.error('Failed to update cart with tax and addresses:', updateErr);
          setError('Failed to update cart. Please try again.');
        }


        setTaxSummary(normalized);
        return normalized;

      } catch (taxErr) {
        console.error('Tax calculation failed:', taxErr);
        setTaxSummary(null);
        setError('Tax calculation failed. Please try again.');
        return null;
      }
    } catch (e) {
      console.error('Address save error:', e);
      setError(`Failed to save address: ${e.message || 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
    // Return null if failed or no tax result
    return null;
  };

  // ---------- PAYMENT HANDLER (with attendee validation & external tax) ----------

  // Handler that combines address save (tax calculation) + payment setup
  const handleBillingContinue = async (addressData) => {
    // console.log('\n=== handleBillingContinue START ===');
    // console.log('Address data received:', addressData);

    if (!addressData || !addressData.country) {
      setError('Please provide a valid address');
      return;
    }

    // Format address data for handleAddressSave
    const formattedAddress = {
      firstName: addressData.firstName || '',
      lastName: addressData.lastName || '',
      streetName: addressData.line1 || addressData.streetName || '',
      houseNumber: addressData.line2 || addressData.houseNumber || '',
      city: addressData.city || '',
      postalCode: addressData.postcode || addressData.zip || addressData.postalCode || '',
      country: addressData.country || 'GB',
      countryName: addressData.countryName || 'United Kingdom',
      state: addressData.state || addressData.province || '',
      phone: addressData.phone || '',
      company: addressData.company || '',
      taxNumber: addressData.taxNumber || ''
    };

    // Call handleAddressSave to sync prices and calculate tax
    // If prices changed, this will throw PRICE_CHANGED error and redirect to cart
    try {
      await handleAddressSave(formattedAddress);
    } catch (error) {
      // If price changed, don't proceed with hiding the form - user will be redirected
      if (error.message === 'PRICE_CHANGED') {
        return;
      }
      // For other errors, also stop processing
      return;
    }

    // Only proceed to hide form if no errors occurred
    // Save billing data for display in filled view
    const billingDataForDisplay = {
      billingAddress: `${formattedAddress.streetName}${formattedAddress.houseNumber ? ' ' + formattedAddress.houseNumber : ''},\n${formattedAddress.city}, ${formattedAddress.state}\n${formattedAddress.countryName || formattedAddress.country}, ${formattedAddress.postalCode}`,
      companyName: addressData.companyName || formattedAddress.company || '-',
      phoneNumber: addressData.phone || formattedAddress.phone || '-',
      purchaseOrderNumber: addressData.poNumber || addressData.purchaseOrderNumber || '-',
      taxNumber: addressData.taxNumber || '-'
    };

    setSavedBillingData(billingDataForDisplay);

    // Force refresh event config before showing payment methods
    // This ensures invoice availability check uses latest merchant config
    if (refetchEventData) {
      refetchEventData(true); // forceRefresh = true to bypass TTL
    }

    setShowBillingForm(false); // Switch to filled view

    // After tax is calculated, handleAddressSave will update taxSummary state
    // We stop here and wait for user to select payment method and click "Pay Now"
    // console.log('Tax calculation completed, billing data saved');
  };

  const handleInvoiceCheckout = async () => {
    // console.log('Invoice Checkout initiated');
    // validate terms first
    if (!termsAccepted) {
      setShowTermsError(true);
      return;
    }

    setProcessingPayment(true);
    setError(null);

    try {
      // Fetch latest cart version to avoid ConcurrentModificationError
      const latestCart = await getCart();
      if (!latestCart) {
        throw new Error('Failed to retrieve fresh cart data');
      }

      const response = await api.post(PLACE_ORDER_INVOICE, {
        cartId: latestCart.id,
        cartVersion: latestCart.version,
        invoiceConfig: eventData ? {
          paymentMethodsConfig: eventData.paymentMethodsConfig,
          invoiceMinThreshold: eventData.invoiceMinThreshold,
          invoiceCutoffDays: eventData.invoiceCutoffDays,
          startDate: eventData.startDate
        } : null
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to place invoice order');
      }

      const data = await response.json();
      // console.log('Invoice order placed:', data);

      // Fetch the full order and apply custom fields (Amber Country, Legal Entity) before navigating
      const fetchedOrder = await getOrderById(data.orderId);
      if (fetchedOrder) {
        await updateOrderCustomFields(fetchedOrder);
      }

      // Navigate to invoice confirmation page
      navigate(`/${eventKey}/invoice-confirmation?orderId=${data.orderId}`);

    } catch (err) {
      console.error('Invoice checkout error:', err);
      setError(err.message || 'Failed to place order');
      setProcessingPayment(false);
    }
  };

  const handleCheckout = async (skipValidation = false) => {
    // Reset failure state on new attempt to allow retries or different outcomes
    setCardPaymentFailed(false);

    // console.log('\n=== handleCheckout START ===');
    // console.log('Cart:', cart);
    // console.log('Cart lineItems count:', cart?.lineItems?.length);
    // console.log('attendeesData:', attendeesData);
    // console.log('taxSummary:', taxSummary);
    // console.log('skipValidation:', skipValidation);

    // Step 1: Validate discounts before payment
    const validationResult = await validateCartDiscounts();

    // If validation changed the cart, we need to handle it
    if (validationResult.shouldStop) {
      const newCart = validationResult.cart;
      if (newCart) {
        // Update state
        setCart(newCart);

        // CRITICAL: Re-calculate tax immediately using the NEW cart and EXISTING address.
        // This ensures the "Total" is correct (Subtotal + Tax) immediately.
        if (address && addressSaved) {
          console.log('Re-calculating tax after discount update...');
          // CRITICAL: Pass 'newCart' as override to avoid fetching stale data
          const forcedTaxResult = await handleAddressSave(address, newCart);
          if (forcedTaxResult) {
            // Tax summary updated by handleAddressSave
            console.log('Tax re-calculated successfully');
          } else {
            setTaxSummary(null); // Fallback
          }
        } else {
          setTaxSummary(null);
        }
      }
      // Set error message AFTER handleAddressSave, because handleAddressSave clears errors internally
      setError(validationResult.message || 'Cart updated. Please review details.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const validatedCart = validationResult.cart || cart;

    // Step 2: Ensure tax summary exists before payment (double check)
    // If missing, try to calculate it now
    if (!taxSummary && address && addressSaved) {
      console.log('Tax summary missing, attempting calculation...');
      const result = await handleAddressSave(address, validatedCart);
      if (!result) {
        console.error('Tax summary missing and calculation failed.');
        setError('Tax calculation is required before payment. Please try again.');
        return;
      }
    } else if (!taxSummary) {
      console.error('Tax summary is missing. Cannot proceed to payment.');
      setError('Tax calculation is required before payment. Please try again.');
      return;
    }

    // Only validate attendees if not skipping validation and attendee data exists
    const hasAnyAttendeeData = Object.keys(attendeesData).length > 0;

    if (!skipValidation && hasAnyAttendeeData) {
      const { hasErrors, errors } = validateAttendees(cart, attendeesData);
      if (hasErrors) {
        setAttendeeFormErrors(errors);
        return;
      }
    }

    try {
      const cartUpdateActions = buildAttendeeSplitActions(cart, attendeesData);

      // Update cart with split line items if there are attendees
      let finalCart = cart;
      if (cartUpdateActions.length > 0) {
        try {
          finalCart = await updateCart(cartUpdateActions);
          if (!finalCart) {
            throw new Error('Cart update returned null');
          }
          // Reload cart to get fresh data with new line item IDs
          const reloadedCart = await getCart();
          if (reloadedCart) {
            finalCart = reloadedCart;
          }

          // CRITICAL: Re-apply external tax to the NEW line items created after attendee split
          if (taxSummary && taxSummary.taxRate && finalCart.lineItems && finalCart.lineItems.length > 0) {
            // console.log('Re-applying external tax to split line items...');
            const taxRate = taxSummary.taxRate;
            const shippingCountry = finalCart.shippingAddress?.country || finalCart.country || 'US';

            // Apply the same tax rate to all new line items
            const taxReapplyActions = finalCart.lineItems.map((item) => ({
              action: 'setLineItemTaxRate',
              lineItemId: item.id,
              externalTaxRate: {
                name: 'Custom Tax',
                amount: taxRate,
                country: shippingCountry,
                includedInPrice: false,
              },
            }));

            if (taxReapplyActions.length > 0) {
              // console.log(`Applying external tax (${(taxRate * 100).toFixed(2)}%) to ${taxReapplyActions.length} line items`);
              finalCart = await updateCart(taxReapplyActions);
              // console.log('External tax re-applied to all line items');
            }
          }
        } catch (cartUpdateErr) {
          console.error('Failed to update cart with attendee data:', cartUpdateErr);
          setError('Failed to save attendee information.');
          setProcessingPayment(false);
          return;
        }
      }

      // Ensure we have a valid cart before proceeding
      if (!finalCart || !finalCart.id) {
        setError('Cart is invalid. Please try again.');
        setProcessingPayment(false);
        return;
      }

      // Inline payment flow: create Payment Intent and render Elements
      // console.log('Preparing inline payment with external tax:', {
      //   cartId: finalCart.id,
      //   taxRate: taxSummary?.taxRate,
      //   grandTotal: taxSummary?.grandTotal,
      // });

      const productStoreMap = getProductStoreMap();
      const response = await api.post(CREATE_PAYMENT_INTENT, {
        cartId: finalCart.id,
        productStoreMap,
        taxSummary,
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to create payment intent');
      }
      const data = await response.json();

      // Update state, but also return the data for the immediate caller
      setClientSecret(data.clientSecret);
      setPiId(data.paymentIntentId);
      setProcessingPayment(false);

      return {
        clientSecret: data.clientSecret,
        paymentIntentId: data.paymentIntentId
      };

    } catch (err) {
      console.error('Checkout error:', err);
      setError(err.message || 'Failed to process checkout');
      setProcessingPayment(false);
      throw err; // Re-throw so caller knows it failed
    }
  };

  if (loading) {
    return (
      <div className="checkout-container">
        <div className="checkout-loading">
          <div className="checkout-spinner"></div>
          <p>Loading checkout...</p>
        </div>
      </div>
    );
  }

  if (!cart) {
    return (
      <div className="checkout-container">
        <div className="checkout-empty">
          <h2>No items to checkout</h2>
          <button onClick={() => navigate(`/${eventKey}`)} className="btn-primary">
            Continue Shopping
          </button>
        </div>
      </div>
    );
  }

  // Gate the entire page rendering when transitioning to payment step
  // Wait for clientSecret (Stripe Payment Intent) to be ready before showing ANYTHING
  // MODIFIED: We no longer wait for clientSecret to show payment form, as we generate it on "Pay Now"
  // if (!showBillingForm && !clientSecret && !error) {
  //   return (
  //     <div className="checkout-container">
  //       <div className="checkout-loading">
  //         <div className="checkout-spinner"></div>
  //         <p>Preparing secure payment...</p>
  //       </div>
  //     </div>
  //   );
  // }

  const storeKeys = Object.keys(storeBreakdown);
  const isMultiStore = storeKeys.length > 1;
  // const { subtotalBeforeDiscount, discountAmount, subtotal } = computeCartTotals(cart);
  // USE BACKEND TOTALS DIRECTLY
  // cart.subtotal is Gross (sum of prices). cart.totalDiscount is Discount.
  const subtotalBeforeDiscount = (cart.subtotal || 0) / 100;
  const discountAmount = (cart.totalDiscount || 0) / 100;
  // Net subtotal (before tax)
  const subtotal = subtotalBeforeDiscount - discountAmount;

  return (
    <>
      <div className="checkout-container">
        {/* <ContextDisplay /> */}

        {/* Calculate corrected total to handle stale CT data */}
        {/* If computeCartTotals says subtotal is X, we should trust it over cart.totalPrice if they differ */}
        {(() => {
          // We can use the values already computed above from computeCartTotals(cart)
          // const { subtotalBeforeDiscount, discountAmount, subtotal } = computeCartTotals(cart);

          // Construct corrected total object
          // subtotal from computeCartTotals includes discount logic but EXCLUDES tax
          // If taxSummary exists, grandTotal handles it.
          // If taxSummary missing, we used to show cart.totalPrice.
          // Now we show strict Subtotal.

          // BUT cart.totalPrice usually includes Tax? 
          // In External Tax Mode, cart.totalPrice usually excludes Tax until tax is added?
          // Actually, subtotal from computeCartTotals is Net Total (Price - Discount).

          // So correctedTotal should be subtotal.
          const correctedTotal = {
            ...cart.totalPrice,
            centAmount: Math.round(subtotal * 100)
          };

          return null; // Just logic block, actually applied below in prop
        })()}

        <CheckoutHeader onBack={() => navigate(`/${eventKey}/cart`)} />

        {/* Mobile Order Summary - Visible only on mobile (< 576px) */}
        <div className="min-[576px]:hidden w-full max-w-[350px] mx-auto mb-4">
          <OrderSummary
            lineItems={transformedLineItems}
            subtotal={{ centAmount: Math.round(subtotalBeforeDiscount * 100), currencyCode: cart.currency || 'USD' }}
            totalDiscount={{ centAmount: Math.round(discountAmount * 100), currencyCode: cart.currency || 'USD' }}
            total={{
              centAmount: Math.round(subtotal * 100),
              currencyCode: cart.currency || 'USD'
            }}
            tax={getTaxForSummary(taxSummary, subtotal)}
            appliedDiscounts={getAppliedDiscountsForSummary(cart, discountAmount, subtotalBeforeDiscount)}
            onApplyDiscount={handleApplyDiscount}
            onRemoveDiscount={handleRemoveDiscount}
            error={discountError}
            isLoading={applyingDiscount}
            onClearError={() => setDiscountError(null)}
            showActiveCodes={true}
            disabled={loading}
            placeholder="Enter discount code"
            buttonText="Apply"
          />
        </div>

        {displayError && (
          <CheckoutErrorBanner
            message={displayError}
            onDismiss={() => { setError(null); setCartError(null); }}
          />
        )}

        <div className="checkout-layout">
          {/* Billing Details / Payment Form - Left Side */}
          <div className="checkout-billing-section">
            {showBillingForm ? (
              // Show billing form initially or when editing
              <BillingDetails
                onContinueToPayment={handleBillingContinue}
                initialData={
                  savedBillingData ? {
                    // Address fields
                    ...address,
                    // Your details fields from savedBillingData
                    companyName: savedBillingData.companyName !== '-' ? savedBillingData.companyName : '',
                    phone: savedBillingData.phoneNumber !== '-' ? savedBillingData.phoneNumber : '',
                    phoneNumber: savedBillingData.phoneNumber !== '-' ? savedBillingData.phoneNumber : '',
                    poNumber: savedBillingData.purchaseOrderNumber !== '-' ? savedBillingData.purchaseOrderNumber : '',
                    purchaseOrderNumber: savedBillingData.purchaseOrderNumber !== '-' ? savedBillingData.purchaseOrderNumber : '',
                    taxNumber: savedBillingData.taxNumber !== '-' ? savedBillingData.taxNumber : ''
                  } : address
                }
              />
            ) : (
              // Show payment form immediately after billing is complete
              <div className="payment-form-container">
                <BillingDetailsFilled
                  billingData={savedBillingData}
                  onEdit={() => {
                    setShowBillingForm(true);
                    setTaxSummary(null);
                    setClientSecret(null);
                    setPiId(null);
                    setProcessingPayment(false);
                  }}
                />

                {/* Unified Payment Methods Section */}
                {(!error && !processingPayment && !processingPayLater && false) ? (
                  // Disabled this loading state since we don't auto-load payment intent anymore
                  <div className="flex flex-col items-center justify-center py-12">
                    <div className="checkout-spinner mb-4"></div>
                    <p className="text-gray-500">Loading payment options...</p>
                  </div>
                ) : (
                  <div className="w-full max-w-[588px] max-[576px]:max-w-[350px] mx-auto mt-6 mb-12 pt-8 border-t border-[#EAECF0] flex flex-col" style={{ fontFamily: 'Nano Sans, sans-serif' }}>
                    <div>
                      <h2 className="font-aleo font-semibold text-[26px] leading-[32px] text-[#182230] mb-[4px] w-[462px] max-[576px]:w-full max-[576px]:max-w-[350px]">Payment methods</h2>
                      <p className="font-noto font-normal text-[14px] leading-[24px] text-[#667085] mb-[24px] w-[462px] max-[576px]:w-full max-[576px]:max-w-[350px]">
                        Choose your payment method to complete your purchase.
                      </p>
                    </div>

                    {/* CARD PAYMENT METHOD */}
                    <div className="flex flex-col gap-4">
                      {/* Credit Card Section - Wrapped in Elements */}
                      {stripePromise && elementsOptions && (
                        <Elements stripe={stripePromise} options={elementsOptions}>
                          <PaymentInputForm
                            clientSecret={clientSecret}
                            expanded={paymentMethod === 'card'}
                            onToggle={() => setPaymentMethod('card')}
                            totalAmount={taxSummary?.grandTotal || subtotal}
                            currencyCode={cart?.totalPrice?.currencyCode || 'USD'}
                            onCreatePaymentIntent={async () => {
                              // Wrapper to call handleCheckout and return the secret
                              const result = await handleCheckout(true); // skipValidation=true (assuming already validated or re-validating)
                              return result;
                            }}
                            onPaymentSuccess={(paymentIntent) => {
                              // console.log('Payment success:', paymentIntent);
                              navigate(`/${eventKey}/order?payment_intent=${paymentIntent.id}`);
                            }}
                            onPaymentError={(paymentError) => {
                              // Check if we received an object (Stripe Error or JS Error)
                              if (paymentError && typeof paymentError === 'object') {
                                const errorCode = paymentError.code;
                                const declineCode = paymentError.decline_code;

                                if (errorCode && isCardPaymentFailureEligibleForInvoice(errorCode, declineCode)) {
                                  setCardPaymentFailed(true);
                                } else {
                                  // Fallback: show the error message from the object
                                  const msg = paymentError.message || paymentError.toString();
                                  setError(msg);
                                }
                              } else {
                                // Handle string errors or other types
                                setError(paymentError || 'Payment processing failed');
                              }
                            }}
                          />
                        </Elements>
                      )}

                      {/* Pay Later (Invoice) Option */}
                      {(isInvoicePaymentAvailable(cart, eventData) || cardPaymentFailed) && (
                        <InvoicePaymentForm
                          expanded={paymentMethod === 'invoice'}
                          onToggle={() => setPaymentMethod('invoice')}
                          processing={processingPayLater}
                          error={displayError}
                          onPayLater={async (email) => {
                            if (processingPayLater || processingPayment) return;

                            try {
                              setProcessingPayLater(true);
                              setError(null);

                              // 1. Validate Discounts First
                              const validationResult = await validateCartDiscounts();
                              if (validationResult.shouldStop) {
                                // Re-calc tax if cart changed
                                if (validationResult.cart) {
                                  setCart(validationResult.cart);
                                  if (address && addressSaved) {
                                    // Pass validated cart to avoid stale data
                                    await handleAddressSave(address, validationResult.cart);
                                  } else {
                                    setTaxSummary(null);
                                  }
                                }
                                // Set error message AFTER handleAddressSave
                                setError(validationResult.message || 'Cart updated. Please review details.');
                                window.scrollTo({ top: 0, behavior: 'smooth' });

                                // Abort
                                setProcessingPayLater(false);
                                return;
                              }
                              const latestCart = validationResult.cart;

                              if (!latestCart) throw new Error('Failed to retrieve fresh cart data');

                              // 2. Update Cart Email if provided
                              if (email) {
                                try {
                                  // Only update if different to avoid version conflicts if fast clicking?
                                  // But updateCart handles versions.
                                  await updateCart([{
                                    action: 'setCustomerEmail',
                                    email: email
                                  }]);
                                  // console.log('Cart email updated to:', email);
                                } catch (emailErr) {
                                  console.warn('Failed to update cart email:', emailErr);
                                  // We continue anyway, as the order might still succeed on default email
                                }
                              }

                              // 3. Create Invoice Order
                              // We need to get the cart AGAIN after updateCart because version changed
                              const updatedCart = await getCart(); // Safe fetch

                              // Get billing address from saved address state
                              const billingAddress = address ? {
                                country: address.country,
                                firstName: address.firstName,
                                lastName: address.lastName,
                                streetName: address.streetName,
                                city: address.city,
                                postalCode: address.postalCode,
                                state: address.state
                              } : null;

                              // console.log('Creating order with billing address:', billingAddress);
                              // console.log('Full address state:', address);

                              const response = await api.post(PLACE_ORDER_INVOICE, {
                                cartId: updatedCart.id,
                                cartVersion: updatedCart.version,
                                invoiceConfig: eventData ? {
                                  paymentMethodsConfig: eventData.paymentMethodsConfig,
                                  invoiceMinThreshold: eventData.invoiceMinThreshold,
                                  invoiceCutoffDays: eventData.invoiceCutoffDays,
                                  startDate: eventData.startDate,
                                  cardPaymentFailed: cardPaymentFailed
                                } : {
                                  cardPaymentFailed: cardPaymentFailed
                                }
                              });

                              if (!response.ok) {
                                const data = await response.json().catch(() => ({}));
                                throw new Error(data.error || 'Failed to place invoice order');
                              }

                              const data = await response.json();

                              const orderId = data.orderId;
                              if (!orderId) {
                                throw new Error('Order creation failed — no orderId returned');
                              }

                              sessionStorage.setItem('orderId', orderId);

                              // Fetch the full order and apply custom fields (Amber Country, Legal Entity) before navigating
                              const fetchedOrder = await getOrderById(orderId);
                              if (fetchedOrder) {
                                await updateOrderCustomFields(fetchedOrder);
                              }

                              navigate(`/${eventKey}/invoice-confirmation?orderId=${orderId}`);
                            } catch (err) {
                              console.error('Pay Later error:', err);
                              setError(err.message || 'Failed to place order with Pay Later');
                            } finally {
                              setProcessingPayLater(false);
                            }
                          }}
                        />
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Order Summary - Right Side - Visible only on Desktop (>= 576px) */}
          <div className="hidden min-[576px]:block checkout-right-column">
            <OrderSummary
              lineItems={transformedLineItems}
              subtotal={{ centAmount: Math.round(subtotalBeforeDiscount * 100), currencyCode: cart.currency || 'USD' }}
              totalDiscount={{ centAmount: Math.round(discountAmount * 100), currencyCode: cart.currency || 'USD' }}
              total={{
                centAmount: Math.round(subtotal * 100),
                currencyCode: cart.currency || 'USD'
              }}
              tax={getTaxForSummary(taxSummary, subtotal)}
              appliedDiscounts={getAppliedDiscountsForSummary(cart, discountAmount, subtotalBeforeDiscount)}
              onApplyDiscount={handleApplyDiscount}
              onRemoveDiscount={handleRemoveDiscount}
              error={discountError}
              isLoading={applyingDiscount}
              onClearError={() => setDiscountError(null)}
              showActiveCodes={true}
              disabled={loading}
              placeholder="Enter discount code"
              buttonText="Apply"
            />
          </div>
        </div>

      </div >
    </>
  );
};

export default CheckoutPage;