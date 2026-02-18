/**
 * Pure helpers for cart page display and calculations.
 * No API calls; same inputs/outputs as previous inline logic.
 */

/**
 * Sum of discount amounts across line items (from discountedPricePerQuantity).
 * @param {Object} cart - Cart with lineItems
 * @param {string} [currency] - Currency code (defaults to cart.totalPrice.currencyCode or 'USD')
 * @returns {{ centAmount: number, currencyCode: string }}
 */
export function getTotalDiscountAmount(cart, currency) {
  const currencyCode = currency || cart?.totalPrice?.currencyCode || 'USD';
  const total = { centAmount: 0, currencyCode };
  if (!cart?.lineItems) return total;

  cart.lineItems.forEach((item) => {
    item.discountedPricePerQuantity?.forEach((dppq) => {
      dppq.discountedPrice?.includedDiscounts?.forEach((included) => {
        total.centAmount += (included.discountedAmount?.centAmount || 0) * (dppq.quantity || 1);
      });
    });
  });
  return total;
}

/**
 * Multiply a money object by quantity (for synthetic line items).
 * @param {Object} money - { value?: { centAmount, currencyCode }, centAmount?, currencyCode? }
 * @param {number} qty - Quantity
 * @param {string} [fallbackCurrency='USD']
 * @returns {{ centAmount: number, currencyCode: string }}
 */
export function moneyTimesQty(money, qty, fallbackCurrency = 'USD') {
  if (!money) return { centAmount: 0, currencyCode: fallbackCurrency };
  const base = money.value || money;
  return {
    centAmount: (base.centAmount || 0) * qty,
    currencyCode: base.currencyCode || fallbackCurrency,
  };
}

/**
 * Get showAddOns / showOptions toggles for a delegate rate from customer groups.
 * @param {string} delegateRateName - Name of the delegate rate (e.g. from line item custom field)
 * @param {Array} customerGroups - Event customer groups with custom.fields
 * @param {string} [locale] - Locale for group name lookup (e.g. config.locale)
 * @returns {{ showAddOns: boolean, showOptions: boolean }}
 */
export function getDelegateRateToggles(delegateRateName, customerGroups, locale = 'en-US') {
  if (!delegateRateName || !customerGroups?.length) {
    return { showAddOns: true, showOptions: true };
  }

  const matchedGroup = customerGroups.find((g) => {
    const groupName = typeof g.name === 'object' ? g.name[locale] : g.name;
    return groupName === delegateRateName;
  });

  if (!matchedGroup) {
    return { showAddOns: true, showOptions: true };
  }

  const fields = matchedGroup.custom?.fields || {};
  return {
    showAddOns: fields.addOnsToggle === 'enable',
    showOptions: fields.optionsToggle === 'enable',
  };
}
