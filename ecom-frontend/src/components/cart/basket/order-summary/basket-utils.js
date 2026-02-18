import { defaultSupportedLocales } from "./basket-order-summary.theme.js";

/* ---------- Localization ---------- */

export const getLocalizedName = (
  localizedNameObj,
  supportedLocales = defaultSupportedLocales
) => {
  if (!localizedNameObj || typeof localizedNameObj !== "object") return "";
  for (const locale of supportedLocales) {
    if (localizedNameObj[locale]) return localizedNameObj[locale];
  }
  return Object.values(localizedNameObj)[0] || "";
};

/* ---------- Money Safety ---------- */

export const safeMoney = (money, fallbackCurrency = "USD") => ({
  centAmount: typeof money?.centAmount === "number" ? money.centAmount : 0,
  currencyCode: money?.currencyCode || fallbackCurrency,
});

export const extractMoney = (li, defaultCurrency = "USD") => {
  if (!li) return safeMoney(null, defaultCurrency);

  if (li.price?.value?.centAmount != null)
    return safeMoney(li.price.value, defaultCurrency);

  if (li.price?.centAmount != null)
    return safeMoney(li.price, defaultCurrency);

  if (li.total?.centAmount != null)
    return safeMoney(li.total, defaultCurrency);

  if (li.totalPrice?.centAmount != null)
    return safeMoney(li.totalPrice, defaultCurrency);

  return safeMoney(null, defaultCurrency);
};

export const unwrapMoneyInput = (m) => {
  if (!m) return undefined;
  if (m.value?.centAmount != null) return m.value;
  if (m.centAmount != null) return m;
  return undefined;
};

/* ---------- Subtotal ---------- */

export const calculateEffectiveSubtotal = (
  lineItems,
  subtotalUnwrapped,
  subtotalPriceUnwrapped,
  currency,
  defaultCurrency,
  extractMoneyFn
) => {
  if (subtotalUnwrapped)
    return safeMoney(subtotalUnwrapped, currency || defaultCurrency);

  if (subtotalPriceUnwrapped)
    return safeMoney(subtotalPriceUnwrapped, currency || defaultCurrency);

  return lineItems.reduce(
    (acc, li) => {
      const base = extractMoneyFn(li, defaultCurrency);
      acc.centAmount += base.centAmount * (li.quantity || 1);

      if (Array.isArray(li.addons)) {
        li.addons.forEach((addon) => {
          const addonMoney = safeMoney(addon.total || addon.price, acc.currencyCode);
          acc.centAmount += addonMoney.centAmount * (li.quantity || 1);
        });
      }
      return acc;
    },
    { centAmount: 0, currencyCode: currency || defaultCurrency }
  );
};
