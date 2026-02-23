/**
 * Checkout cart loading and discount validation.
 * Encapsulates loadCart and validateCartDiscounts with cart/loading/error state.
 */
import { useState, useCallback } from 'react';
import { getCart, updateCart } from '../../util/cartUtil';

/**
 * @param {Object} options
 * @param {Function} options.navigate - react-router navigate
 * @param {string} options.eventKey - route event key
 * @param {Function} [options.setClientSecret] - called when payment intent should be reset (e.g. invalid discount)
 * @param {Function} [options.setPiId] - called when payment intent should be reset
 * @param {Function} [options.setDiscountError] - called when discount error message should be set
 * @param {Function} [options.showToast] - show toast (e.g. when basket is empty on checkout)
 */
export function useCheckoutCart({ navigate, eventKey, setClientSecret, setPiId, setDiscountError, showToast }) {
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadCart = useCallback(async (retryCount = 0) => {
    try {
      setLoading(true);
      const cartData = await getCart();

      if (!cartData || !cartData.lineItems || cartData.lineItems.length === 0) {
        const justLoggedIn = sessionStorage.getItem('justLoggedIn');

        if (justLoggedIn && retryCount === 0) {
          sessionStorage.removeItem('justLoggedIn');
          await new Promise((resolve) => setTimeout(resolve, 1000));
          return loadCart(1);
        }

        if (showToast) showToast('Your basket has changed');
        navigate(`/${eventKey}/cart`, { replace: true });
        return;
      }

      let finalCart = cartData;
      if (cartData.discountCodes && cartData.discountCodes.length > 0) {
        try {
          const recalculatedCart = await updateCart({
            action: 'recalculate',
            updateProductData: true,
          });
          if (recalculatedCart) {
            if (cartData.totalPrice?.centAmount !== recalculatedCart.totalPrice?.centAmount) {
              if (setClientSecret) setClientSecret(null);
              if (setPiId) setPiId(null);
            }
            finalCart = recalculatedCart;

            const invalidCodes =
              recalculatedCart.discountCodes?.filter((dc) => dc.state !== 'MatchesCart') || [];

            if (invalidCodes.length > 0) {
              const invalidCodeNames = invalidCodes
                .map((dc) => dc.discountCode?.obj?.code || dc.discountCode?.code)
                .filter(Boolean)
                .join(', ');

              for (const invalidDc of invalidCodes) {
                if (invalidDc.discountCode?.id) {
                  try {
                    await updateCart({
                      action: 'removeDiscountCode',
                      discountCode: { typeId: 'discount-code', id: invalidDc.discountCode.id },
                    });
                  } catch (removeErr) {
                    console.warn('Failed to remove invalid discount code:', removeErr);
                  }
                }
              }

              try {
                const freshCart = await getCart();
                if (freshCart) finalCart = freshCart;
              } catch (reloadErr) {
                console.warn('Failed to reload cart after removing invalid codes:', reloadErr);
              }

              if (setDiscountError) {
                setDiscountError(`Oops! The discount code "${invalidCodeNames}" is no longer valid`);
              }
              if (setClientSecret) setClientSecret(null);
              if (setPiId) setPiId(null);
            }
          }
        } catch (recalcErr) {
          console.warn('Failed to recalculate cart discounts:', recalcErr);
        }
      }

      setCart(finalCart);
    } catch (err) {
      console.error('Error loading cart:', err);
      setError('Failed to load cart');
    } finally {
      setLoading(false);
    }
  }, [eventKey, navigate, setClientSecret, setPiId, setDiscountError, showToast]);

  const validateCartDiscounts = useCallback(async () => {
    try {
      const freshCart = await getCart();
      if (!freshCart) return { shouldStop: true, message: 'Failed to retrieve cart' };

      const recalculatedCart = await updateCart({
        action: 'recalculate',
        updateProductData: true,
      });

      if (!recalculatedCart) return { shouldStop: true, message: 'Failed to recalculate cart' };

      let finalCart = recalculatedCart;
      let hasChanges = false;
      let changeMessage = '';

      const invalidCodes =
        finalCart.discountCodes?.filter((dc) => {
          const stateInvalid = dc.state !== 'MatchesCart';
          const isInactive = dc.discountCode?.obj?.isActive === false;
          return stateInvalid || isInactive;
        }) || [];

      if (invalidCodes.length > 0) {
        for (const invalidDc of invalidCodes) {
          if (invalidDc.discountCode?.id) {
            await updateCart({
              action: 'removeDiscountCode',
              discountCode: { typeId: 'discount-code', id: invalidDc.discountCode.id },
            });
            const codeName = invalidDc.discountCode?.obj?.code || 'applied';
            changeMessage = `The discount code "${codeName}" is no longer valid and has been removed.`;
          }
        }
        hasChanges = true;
        if (!changeMessage) {
          changeMessage =
            'Details in your cart have changed. Please review the updated total before proceeding.';
        }

        const cleanedCart = await getCart();
        if (cleanedCart) finalCart = cleanedCart;

        setCart(finalCart);
      }

      if (cart && cart.totalPrice && finalCart.totalPrice) {
        if (cart.totalPrice.centAmount !== finalCart.totalPrice.centAmount) {
          hasChanges = true;
          if (!changeMessage) {
            changeMessage = 'Prices or discounts have been updated. Please review the new total.';
          }
          setCart(finalCart);
        }
      }

      return {
        shouldStop: hasChanges,
        message: changeMessage,
        cart: finalCart,
      };
    } catch (err) {
      console.error('Discount validation failed:', err);
      return { shouldStop: true, message: 'Failed to validate discounts. Please try again.' };
    }
  }, [cart]);

  return {
    cart,
    loading,
    error,
    setCart,
    setError,
    setLoading,
    loadCart,
    validateCartDiscounts,
  };
}
