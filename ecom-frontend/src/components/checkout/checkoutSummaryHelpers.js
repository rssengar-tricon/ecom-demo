/**
 * Pure helpers for checkout order summary display.
 * No API calls; same inputs/outputs as previous inline logic.
 */
import { calculateDiscountPercentage } from '../../util/priceUtil';

/**
 * Format cent amount as currency string.
 * @param {number} centAmount - Price in cents
 * @param {string} [currencyCode] - Currency code (e.g. 'USD')
 * @param {string} [fallbackCurrency='USD'] - Fallback if currencyCode is falsy
 */
export function formatPrice(centAmount, currencyCode, fallbackCurrency = 'USD') {
  const amount = centAmount / 100;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currencyCode || fallbackCurrency,
  }).format(amount);
}

/**
 * Build applied discounts array for OrderSummary from cart and totals.
 * @param {Object} cart - Cart with discountCodes
 * @param {number} discountAmount - Total discount in currency units (e.g. dollars)
 * @param {number} subtotalBeforeDiscount - Subtotal before discount in same units
 * @returns {Array<{code: string, id: string, percentage: number, isProductDiscount: boolean}>}
 */
export function getAppliedDiscountsForSummary(cart, discountAmount, subtotalBeforeDiscount) {
  if (!cart?.discountCodes) return [];
  const discountPercentage = calculateDiscountPercentage(discountAmount, subtotalBeforeDiscount);
  return cart.discountCodes
    .filter((dc) => dc.state === 'MatchesCart')
    .map((dc) => {
      const cartDiscount = dc.discountCode?.obj?.cartDiscounts?.[0]?.obj;
      const nominalPercentage =
        cartDiscount?.value?.type === 'relative' && cartDiscount?.value?.permyriad
          ? cartDiscount.value.permyriad / 100
          : null;
      const isProductDiscount = cartDiscount?.target?.type === 'lineItems';
      return {
        code: dc.discountCode?.obj?.code || dc.discountCode?.code,
        id: dc.discountCode?.id,
        percentage: nominalPercentage ?? discountPercentage,
        isProductDiscount,
      };
    })
    .filter(Boolean);
}

/**
 * Get tax summary for display; re-project if subtotal has changed (stale tax).
 * @param {Object|null} taxSummary - Current tax summary from address save
 * @param {number} subtotal - Current net subtotal in currency units
 * @returns {Object|null} Tax summary object for OrderSummary
 */
export function getTaxForSummary(taxSummary, subtotal) {
  if (!taxSummary) return null;
  if (Math.abs(taxSummary.subtotal - subtotal) > 0.01) {
    const projectedTax = subtotal * (taxSummary.taxRate || 0);
    const projectedGrandTotal = subtotal + projectedTax;
    return {
      ...taxSummary,
      subtotal,
      taxAmount: projectedTax,
      grandTotal: projectedGrandTotal,
    };
  }
  return taxSummary;
}
