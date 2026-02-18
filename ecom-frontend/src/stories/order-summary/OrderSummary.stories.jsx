import '../../index.css'; // Import Tailwind CSS for proper styling
import OrderSummary from '../../components/cart/basket/order-summary/BasketOrderSummary';
import AppContext from '../../appContext';
import {
  mockLineItems,
  mockLineItemsWithAddons,
  mockLineItemsSingleItem,
  mockLineItemsMultipleCurrencies,
  mockSubtotalPrice,
} from '../../components/cart/basket/order-summary/mockData';

const meta = {
  title: 'OrderSummary/OrderSummary',
  component: OrderSummary,
  parameters: {
    layout: 'padded',
  },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <AppContext.Provider value={[{ currency: 'USD', locale: 'en-US', loggedIn: true }, () => { }]}>
        <Story />
      </AppContext.Provider>
    ),
  ],
  argTypes: {
    title: { control: 'text' },
    subtotalLabel: { control: 'text' },
    taxLabel: { control: 'text' },
    checkoutButtonText: { control: 'text' },
    shareButtonText: { control: 'text' },
    paymentAcceptanceText: { control: 'text' },
    showCheckout: { control: 'boolean' },
    showShare: { control: 'boolean' },
    showInvoice: { control: 'boolean' },
    enableDebugLogs: { control: 'boolean' },
    emptyStateCount: { control: 'number' },
    iconSize: {
      control: 'select',
      options: ['sm', 'md', 'lg']
    },
    onCheckout: { action: 'checkout clicked' },
    onShare: { action: 'share clicked' },
  },
};

export default meta;


// Story that matches exactly how cart-page.js uses OrderSummary
export const Default = {
  args: {
    lineItems: mockLineItems,
    effectiveSubtotal: mockSubtotalPrice.value,
    onCheckout: () => console.log('Checkout clicked'),
    showShare: false,
    // Match context/session currency in stories
    locale: 'en-GB',
  },
};


export const WithAddons = {
  args: {
    lineItems: mockLineItemsWithAddons,
    effectiveSubtotal: mockSubtotalPrice.value,
    onCheckout: () => console.log('Checkout clicked'),
    showShare: false,
  },
};


export const SingleItem = {
  args: {
    lineItems: mockLineItemsSingleItem,
    effectiveSubtotal: { centAmount: 29999, currencyCode: 'USD' },
    onCheckout: () => console.log('Checkout clicked'),
    locale: 'en-US',
  },
};


export const EmptyCart = {
  args: {
    lineItems: [],
    effectiveSubtotal: { centAmount: 0, currencyCode: 'USD' },
    onCheckout: () => console.log('Checkout clicked'),
    emptyStateCount: 2,
    locale: 'en-US',
  },
};


export const WithoutCheckout = {
  args: {
    lineItems: mockLineItems,
    effectiveSubtotal: mockSubtotalPrice.value,
    showCheckout: false,
    onCheckout: () => console.log('Checkout clicked'),
    locale: 'en-GB',
  },
};


export const WithoutShare = {
  args: {
    lineItems: mockLineItems,
    effectiveSubtotal: mockSubtotalPrice.value,
    showShare: false,
    onCheckout: () => console.log('Checkout clicked'),
    locale: 'en-GB',
  },
};


export const WithoutInvoice = {
  args: {
    lineItems: mockLineItems,
    effectiveSubtotal: mockSubtotalPrice.value,
    showInvoice: false,
    onCheckout: () => console.log('Checkout clicked'),
    locale: 'en-GB',
  },
};


export const CustomLabels = {
  args: {
    lineItems: mockLineItems,
    effectiveSubtotal: mockSubtotalPrice.value,
    title: 'Shopping Basket',
    subtotalLabel: 'Items Total:',
    taxLabel: 'Taxes and shipping\nwill be calculated\nin the next step',
    checkoutButtonText: 'Continue to Payment',
    paymentAcceptanceText: 'Accepted Payment Methods:',
    onCheckout: () => console.log('Checkout clicked'),
    locale: 'en-GB',
  },
};


export const MultipleCurrencies = {
  args: {
    lineItems: mockLineItemsMultipleCurrencies,
    effectiveSubtotal: mockSubtotalPrice.value,
    onCheckout: () => console.log('Checkout clicked'),
    enableDebugLogs: false,
    locale: 'en-GB',
  },
};


export const MobileView = {
  args: {
    lineItems: mockLineItems,
    effectiveSubtotal: mockSubtotalPrice.value,
    onCheckout: () => console.log('Checkout clicked'),
    locale: 'en-GB',
  },
  parameters: {
    viewport: {
      defaultViewport: 'mobile1',
    },
  },
};
