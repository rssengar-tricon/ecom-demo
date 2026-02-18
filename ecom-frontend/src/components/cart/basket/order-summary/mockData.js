/**
 * Mock data for OrderSummary component stories
 */

export const mockLineItems = [
  {
    id: '1',
    name: 'Premium Ticket - General Admission',
    productName: 'Premium Ticket - General Admission',
    quantity: 1,
    price: {
      value: {
        centAmount: 49999,
        currencyCode: 'USD',
      },
    },
  },
  {
    id: '2',
    name: 'VIP Access Pass',
    productName: 'VIP Access Pass',
    quantity: 1,
    price: {
      value: {
        centAmount: 29999,
        currencyCode: 'USD',
      },
    },
  },
];

export const mockLineItemsWithAddons = [
  {
    id: '1',
    name: 'AI Conference',
    productName: 'AI Conference',
    quantity: 1,
    price: {
      value: {
        centAmount: 129900,  // Base price $1,299
        currencyCode: 'USD',
      },
    },
    addons: [
      {
        name: 'AI Implementation in Business',
        total: {
          centAmount: 39900,  // $399
          currencyCode: 'USD',
        },
      },
      {
        name: 'AI-Hackathons with OpenAI',
        total: {
          centAmount: 59900,  // $599
          currencyCode: 'USD',
        },
      },
    ],
  },
];

export const mockLineItemsSingleItem = [
  {
    id: '1',
    name: 'Standard Admission',
    productName: 'Standard Admission',
    quantity: 1,
    price: {
      value: {
        centAmount: 29999,
        currencyCode: 'USD',
      },
    },
  },
];

export const mockLineItemsMultipleCurrencies = [
  {
    id: '1',
    name: 'European Conference Pass',
    productName: 'European Conference Pass',
    quantity: 1,
    price: {
      value: {
        centAmount: 85000,
        currencyCode: 'EUR',
      },
    },
  },
  {
    id: '2',
    name: 'Digital Access',
    productName: 'Digital Access',
    quantity: 1,
    price: {
      value: {
        centAmount: 4999,
        currencyCode: 'USD',
      },
    },
  },
];

export const mockSubtotalPrice = {
  value: {
    centAmount: 79998,
    currencyCode: 'USD',
  },
};

export const mockPaymentMethods = [
  {
    id: 'mastercard',
    name: 'Mastercard',
    show: true,
    icon: '',
  },
  {
    id: 'amex',
    name: 'American Express',
    show: true,
    icon: '',
  },
  {
    id: 'visa',
    name: 'Visa',
    show: true,
    icon: '',
  },
  {
    id: 'invoice',
    name: 'Invoice',
    show: true,
    icon: '',
  },
];
