
import React from 'react';
import OrderSummary from './order-summary';

export default {
    title: 'Checkout/OrderSummary',
    component: OrderSummary,
};

const Template = (args) => <OrderSummary {...args} />;

// Mock Data
const mockCurrency = 'USD';
const mockLineItems = [
    {
        id: '1',
        name: { 'en-US': 'Commercetools Tee' },
        quantity: 2,
        totalPrice: { centAmount: 5000, currencyCode: mockCurrency, fractionDigits: 2 },
        variant: { sku: 'M0E20130820E90Z' },
    },
    {
        id: '2',
        name: { 'en-US': 'Commercetools Cap' },
        quantity: 1,
        totalPrice: { centAmount: 1500, currencyCode: mockCurrency, fractionDigits: 2 },
    }
];

// Scenario 1: Discount applied, No Tax (Default/initial state before address)
export const WithDiscountNoTax = Template.bind({});
WithDiscountNoTax.args = {
    lineItems: mockLineItems,
    subtotal: { centAmount: 6500, currencyCode: mockCurrency },
    totalDiscount: { centAmount: 650, currencyCode: mockCurrency },
    total: { centAmount: 5850, currencyCode: mockCurrency },
    appliedDiscounts: [
        { code: 'SUMMER10', id: 'd1' }
    ],
    tax: null,
    onApplyDiscount: (code) => new Promise(resolve => setTimeout(() => { alert(`Applied ${code}`); resolve(); }, 1000)),
    onRemoveDiscount: (dc) => new Promise(resolve => setTimeout(() => { alert(`Removed ${dc.code}`); resolve(); }, 1000)),
};

// Scenario 2: No Discount, No Tax
export const NoDiscountNoTax = Template.bind({});
NoDiscountNoTax.args = {
    ...WithDiscountNoTax.args,
    totalDiscount: { centAmount: 0, currencyCode: mockCurrency },
    total: { centAmount: 6500, currencyCode: mockCurrency },
    appliedDiscounts: [],
};

// Scenario 3: Discount applied, With Tax (After address)
export const WithDiscountAndTax = Template.bind({});
WithDiscountAndTax.args = {
    ...WithDiscountNoTax.args,
    tax: {
        taxAmount: 11.90,
        grandTotal: 70.40,
        taxPortions: [
            { name: 'State Tax', rate: 0.04, amount: 2.60 },
            { name: 'VAT', rate: 0.14, amount: 9.30 }
        ]
    },
    total: { centAmount: 5850, currencyCode: mockCurrency }, // Original cart total ignored in favor of tax.grandTotal
};

// Scenario 4: No Discount, With Tax
export const NoDiscountWithTax = Template.bind({});
NoDiscountWithTax.args = {
    ...NoDiscountNoTax.args,
    tax: {
        taxAmount: 11.90,
        grandTotal: 76.90,
        taxPortions: [
            { name: 'VAT', rate: 0.18, amount: 11.90 }
        ]
    },
};
