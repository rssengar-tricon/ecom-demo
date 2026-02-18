export const defaultConfig = {
  text: {
    title: "Order summary",
    subtotalLabel: "Sub Total:",
    taxLabel: "+ tax and discount\napplied at checkout",
    checkoutButtonText: "Checkout",
    shareButtonText: "Share your basket",
    paymentAcceptanceText: "We accept:",
    emptySlotText: "Slot",
    defaultProductName: "Product",
  },
  localization: {
    defaultCurrency: "USD",
    supportedLocales: ["en-US", "en-GB", "en"],
  },
  layout: {
    showCheckout: true,
    showShare: true,
    showInvoice: true,
    emptyStateCount: 2,
  },
};
