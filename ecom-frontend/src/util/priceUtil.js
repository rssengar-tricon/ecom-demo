import config from '../config';

export function formatPrice(price, locale) {
  // console.log('FORMAT PRICE', price, locale);
  let value = price;
  if (price.value) {
    value = price.value;
  }
  // Truncate to 2 decimal places without rounding (e.g., 7.748 → 7.74)
  return new Intl.NumberFormat(locale || config.locale,
    {
      style: 'currency',
      currency: value.currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value.centAmount / 100);
}


export function formatDiscount(discount) {
  const currency = sessionStorage.getItem('currency');
  // console.log('FORMAT DISCOUNT', discount);
  if (discount.value.type === 'relative' && discount.value.permyriad) {
    return discount.value.permyriad / 100 + "%";
  }
  if (discount.value.type === 'absolute') {
    const money = discount.value.money.find(m => m.currencyCode === currency);
    if (money) {
      return formatPrice(money);
    }
  }
  return 'unknown discount type';
}

// Helper to calculate discount percentage
export function calculateDiscountPercentage(discountAmount, subtotal) {
  if (!subtotal || subtotal === 0) return 0;
  return Math.round((discountAmount / subtotal) * 100);
}
