import { MemoryRouter } from 'react-router-dom';
import AppContext from '../../appContext';
import MiniBasket from '../../components/cart/mini-basket/MiniBasket';
import LineItem from '../../components/shared/LineItem';
import OrderSummary from '../../components/shared/OrderSummary';

export default {
    title: 'Cart/MiniBasket',
    component: MiniBasket,
    parameters: {
        layout: 'centered',
    },
    tags: ['autodocs'],
    decorators: [
        (Story) => (
            <AppContext.Provider value={[{ loggedIn: true, currency: 'EUR', locale: 'en-GB' }, () => { }]}>
                <MemoryRouter>
                    <Story />
                </MemoryRouter>
            </AppContext.Provider>
        )
    ]
};

const mockItems = [
    {
        id: '1',
        title: 'Conference Pass',
        quantity: 2,
        price: 299.99,
        currencyCode: 'EUR',
        locale: 'en-GB',
        passType: 'Conference'
    },
    {
        id: '2',
        title: 'Workshop Access',
        quantity: 1,
        price: 150.00,
        currencyCode: 'EUR',
        locale: 'en-GB',
        passType: 'Workshop'
    }
];

export const Empty = {
    args: {
        children: <button className="p-2 bg-blue-500 text-white rounded">Open Basket</button>,
        items: []
    },
};

export const Populated = {
    args: {
        ...Empty.args,
        items: mockItems,
    },
};

export const OpenByDefault = {
    args: {
        ...Populated.args,
        isOpen: true,
    },
    parameters: {
        // Add some padding to see the absolute positioned dropdown if needed
        layout: 'padded',
    },
    decorators: [
        (Story) => (
            <div className="h-96 flex justify-center items-start pt-4">
                <Story />
            </div>
        )
    ]
};

// Subcomponent stories for visual checking
export const LineItemStory = {
    component: LineItem,
    args: {
        item: mockItems[0],
        onDelete: () => alert('Delete clicked'),
        onIncrement: () => alert('Increment clicked')
    },
    decorators: [
        (Story) => (
            <div className="w-80 bg-white p-4 items-center">
                <Story />
            </div>
        )
    ]
};

export const SummaryStory = {
    component: OrderSummary,
    args: {
        items: mockItems
    },
    decorators: [
        (Story) => (
            <div className="w-80 bg-white p-4">
                <Story />
            </div>
        )
    ]
};
