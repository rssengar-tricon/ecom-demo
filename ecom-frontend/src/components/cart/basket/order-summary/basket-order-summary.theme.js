import { defaultConfig } from "./basket-order-summary.config.js";

export const orderSummaryTheme = {
  title: "text-lg font-semibold text-gray-900 mb-3",
  divider: "border-t border-gray-200 my-4",
  subtotalLabel: "text-sm font-bold text-gray-700",
  subtotalValue: "text-2xl font-semibold text-gray-900",
  taxLabel: "text-xs text-gray-500 text-right",
  buttonPrimary:
    "w-full bg-black text-white rounded-lg py-3 flex items-center justify-center gap-2",
  buttonSecondary:
    "w-full border border-gray-300 rounded-lg py-2 flex items-center justify-center gap-2",
};

export const defaultSupportedLocales =
  defaultConfig.localization.supportedLocales;

export const defaultIconSizeMap = {
  xs: 10,
  sm: 12,
  md: 14,
  lg: 18,
  xl: 24,
};
