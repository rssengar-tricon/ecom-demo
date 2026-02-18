/**
 * Discount code state and handlers for checkout.
 * Same API calls and payloads as previous inline logic.
 */
import { useState, useCallback } from 'react';

/**
 * @param {Object} options
 * @param {Function} options.updateCart - cartUtil updateCart
 * @param {Function} options.getCart - cartUtil getCart
 * @param {Function} options.setCart - set cart state
 * @param {Function} options.setDiscountError - set discount error (caller owns state)
 * @param {Function} [options.setClientSecret] - reset payment intent
 * @param {Function} [options.setPiId] - reset payment intent id
 * @param {Function} [options.setTaxSummary] - invalidate tax when discount changes
 * @param {Function} [options.setError] - set generic error on page
 */
export function useCheckoutDiscounts({
  updateCart,
  getCart,
  setCart,
  setDiscountError,
  setClientSecret,
  setPiId,
  setTaxSummary,
  setError,
}) {
  const [applyingDiscount, setApplyingDiscount] = useState(false);

  const handleApplyDiscount = useCallback(
    async (code) => {
      if (!code) return;
      setApplyingDiscount(true);
      setDiscountError(null);
      if (setError) setError(null);
      if (setClientSecret) setClientSecret(null);
      if (setPiId) setPiId(null);
      if (setTaxSummary) setTaxSummary(null);

      try {
        const updated = await updateCart({
          action: 'addDiscountCode',
          code,
        });
        if (updated) {
          const appliedCode = updated.discountCodes?.find(
            (dc) =>
              (dc.discountCode?.obj?.code || dc.discountCode?.code)?.toUpperCase() === code.toUpperCase()
          );

          if (appliedCode && appliedCode.state !== 'MatchesCart') {
            try {
              const cartAfterRemove = await updateCart({
                action: 'removeDiscountCode',
                discountCode: { typeId: 'discount-code', id: appliedCode.discountCode?.id },
              });
              if (cartAfterRemove) setCart(cartAfterRemove);
            } catch (removeErr) {
              console.warn('Failed to remove ineligible discount:', removeErr);
              const freshCart = await getCart();
              if (freshCart) setCart(freshCart);
            }
            if (appliedCode.state === 'DoesNotMatchCart') {
              setDiscountError('Add more items to apply this discount code');
            } else {
              setDiscountError(`Oops! The discount code "${code}" is no longer valid`);
            }
          } else if (appliedCode) {
            const freshCartForCheck = await getCart();
            const freshAppliedCode = freshCartForCheck?.discountCodes?.find(
              (dc) =>
                (dc.discountCode?.obj?.code || dc.discountCode?.code)?.toUpperCase() === code.toUpperCase()
            );

            if (freshCartForCheck && freshAppliedCode) {
              const cartDiscounts = freshAppliedCode.discountCode?.obj?.cartDiscounts || [];
              const isProductSpecific = cartDiscounts.some(
                (cd) =>
                  cd.obj?.target?.type === 'lineItems' || cd.obj?.target?.type === 'multiBuyLineItems'
              );

              if (isProductSpecific) {
                const cartDiscountIds = cartDiscounts.map((cd) => cd.id);
                const isEffective = freshCartForCheck.lineItems.some((item) =>
                  item.discountedPrice?.includedDiscounts?.some((id) =>
                    cartDiscountIds.includes(id.discount.id)
                  )
                );

                if (!isEffective) {
                  try {
                    const cartAfterRemove = await updateCart({
                      action: 'removeDiscountCode',
                      discountCode: {
                        typeId: 'discount-code',
                        id: freshAppliedCode.discountCode?.id,
                      },
                    });
                    if (cartAfterRemove) setCart(cartAfterRemove);
                  } catch (e) {
                    console.warn(e);
                    const freshCart = await getCart();
                    if (freshCart) setCart(freshCart);
                  }
                  setDiscountError('This discount is not applicable for these products');
                } else {
                  setCart(freshCartForCheck);
                  setDiscountError(null);
                }
              } else {
                setCart(freshCartForCheck);
                setDiscountError(null);
              }
            } else {
              setCart(updated);
              setDiscountError(null);
            }
          } else {
            setCart(updated);
            setDiscountError(null);
          }
        } else {
          setDiscountError('Oops! This code is not valid');
        }
      } catch (err) {
        console.error('Apply discount error:', err);
        setDiscountError('Oops! This code is not valid');
        if (setError) setError(null);
      } finally {
        setApplyingDiscount(false);
      }
    },
    [
      updateCart,
      getCart,
      setCart,
      setClientSecret,
      setPiId,
      setTaxSummary,
      setError,
    ]
  );

  const handleRemoveDiscount = useCallback(
    async (discountId) => {
      try {
        if (setClientSecret) setClientSecret(null);
        if (setPiId) setPiId(null);
        if (setTaxSummary) setTaxSummary(null);

        const updated = await updateCart({
          action: 'removeDiscountCode',
          discountCode: { typeId: 'discount-code', id: discountId },
        });
        if (updated) {
          setCart(updated);
          setDiscountError(null);
          if (setError) setError(null);
        } else {
          const freshCart = await getCart();
          if (freshCart) setCart(freshCart);
        }
      } catch (err) {
        console.error('Remove discount error:', err);
        try {
          const freshCart = await getCart();
          if (freshCart) {
            setCart(freshCart);
            const stillHasDiscount = freshCart.discountCodes?.some(
              (dc) => dc.discountCode?.id === discountId
            );
            if (!stillHasDiscount) {
              setDiscountError(null);
              if (setError) setError(null);
            } else {
              if (setError) setError('Failed to remove discount code');
            }
          }
        } catch (reloadErr) {
          console.error('Failed to reload cart:', reloadErr);
          if (setError) setError('Failed to remove discount code');
        }
      }
    },
    [updateCart, getCart, setCart, setClientSecret, setPiId, setTaxSummary, setError]
  );

  return {
    applyingDiscount,
    handleApplyDiscount,
    handleRemoveDiscount,
  };
}
