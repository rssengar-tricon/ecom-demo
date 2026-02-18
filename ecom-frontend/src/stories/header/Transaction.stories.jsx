import Transaction from '../../components/header/Transaction';
import { MemoryRouter, Routes, Route } from 'react-router-dom';

export default {
    title: 'Header/Transaction',
    component: Transaction,
    parameters: {
        layout: 'fullscreen',
    },
    tags: ['autodocs'],
};

// Checkout component logic relies on useLocation to determine visibility
const RouterDecorator = (Story, context) => {
    const { initialEntry } = context.args;
    return (
        <MemoryRouter initialEntries={[initialEntry || '/']}>
            <Story />
        </MemoryRouter>
    );
};

export const SecureCheckout = {
    args: {
        initialEntry: '/checkout',
    },
    decorators: [RouterDecorator],
};

export const SecureBasket = {
    args: {
        initialEntry: '/cart',
    },
    decorators: [RouterDecorator],
};

// Should not render anything for non-specified routes, but for visual test we show one valid state
export const PaymentSuccess = {
    args: {
        initialEntry: '/payment-success',
    },
    decorators: [RouterDecorator],
};

export const Mobile = {
    args: {
        initialEntry: '/checkout',
    },
    decorators: [RouterDecorator],
    parameters: {
        viewport: {
            defaultViewport: 'mobile1',
        },
    },
};
