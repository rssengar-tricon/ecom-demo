import InvoiceConfirmation from './InvoiceConfirmation';

// Mock order data for stories
const mockOrderData = {
    id: 'order-123',
    orderNumber: 'ORD-2024-001',
    customerEmail: 'customer@example.com',
    createdAt: new Date().toISOString(),
    totalPrice: {
        centAmount: 16200,
        currencyCode: 'USD'
    },
    lineItems: [
        {
            id: 'item-1',
            name: {
                'en-US': 'Guacamole, Salsa & Margarita Experience'
            },
            quantity: 3,
            price: {
                value: {
                    centAmount: 5400
                }
            }
        }
    ]
};

const mockOrderDataWithDiscount = {
    ...mockOrderData,
    lineItems: [
        {
            id: 'item-1',
            name: {
                'en-US': 'Cycling Adventure'
            },
            quantity: 2,
            price: {
                value: {
                    centAmount: 10800
                }
            }
        }
    ],
    totalPrice: {
        centAmount: 16200,
        currencyCode: 'USD'
    }
};

export default {
    title: 'Components/InvoiceConfirmation',
    component: InvoiceConfirmation,
    parameters: {
        layout: 'fullscreen',
    },
    argTypes: {
        onReturnHome: { action: 'return home clicked' },
    },
};

// Default story
export const Default = {
    args: {
        orderData: mockOrderData,
        loading: false,
        error: null,
    },
};

// With discount
export const WithDiscount = {
    args: {
        orderData: mockOrderDataWithDiscount,
        loading: false,
        error: null,
    },
};

// Loading state
export const Loading = {
    args: {
        orderData: null,
        loading: true,
        error: null,
    },
};

// Error state
export const Error = {
    args: {
        orderData: null,
        loading: false,
        error: 'Failed to load order details. Please try again.',
    },
};

// No order found
export const NoOrderFound = {
    args: {
        orderData: null,
        loading: false,
        error: 'No order found. Please complete checkout first.',
    },
};

// Multiple items
export const MultipleItems = {
    args: {
        orderData: {
            ...mockOrderData,
            lineItems: [
                {
                    id: 'item-1',
                    name: {
                        'en-US': 'Yoga Flow'
                    },
                    quantity: 2,
                    price: {
                        value: {
                            centAmount: 5400
                        }
                    }
                },
                {
                    id: 'item-2',
                    name: {
                        'en-US': 'Cycling Adventure'
                    },
                    quantity: 1,
                    price: {
                        value: {
                            centAmount: 16200
                        }
                    }
                }
            ],
            totalPrice: {
                centAmount: 27000,
                currencyCode: 'USD'
            }
        },
        loading: false,
        error: null,
    },
};
