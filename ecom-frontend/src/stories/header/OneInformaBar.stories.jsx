import OneInformaBar from '../../components/header/OneInformaBar';
import AppContext from '../../appContext';
import { MemoryRouter } from 'react-router-dom';
import { useState } from 'react';

export default {
    title: 'Header/OneInformaBar',
    component: OneInformaBar,
    parameters: {
        layout: 'fullscreen',
    },
    tags: ['autodocs'],
};

// Mock AppContext
const MockAppProvider = ({ children, initialState }) => {
    const [context, setContext] = useState(initialState);
    return (
        <AppContext.Provider value={[context, setContext]}>
            {children}
        </AppContext.Provider>
    );
};

export const Guest = {
    decorators: [
        (Story) => (
            <MockAppProvider initialState={{ loggedIn: false, locale: 'en-US' }}>
                <MemoryRouter>
                    <Story />
                </MemoryRouter>
            </MockAppProvider>
        )
    ]
};

export const LoggedIn = {
    decorators: [
        (Story) => (
            <MockAppProvider initialState={{
                loggedIn: true,
                userInfo: { given_name: 'John' },
                locale: 'en-US'
            }}>
                <MemoryRouter>
                    <Story />
                </MemoryRouter>
            </MockAppProvider>
        )
    ]
};

export const FrenchLocale = {
    decorators: [
        (Story) => (
            <MockAppProvider initialState={{
                loggedIn: false,
                locale: 'fr-FR'
            }}>
                <MemoryRouter>
                    <Story />
                </MemoryRouter>
            </MockAppProvider>
        )
    ]
};

export const Mobile = {
    decorators: [
        (Story) => (
            <MockAppProvider initialState={{ loggedIn: false, locale: 'en-US' }}>
                <MemoryRouter>
                    <Story />
                </MemoryRouter>
            </MockAppProvider>
        )
    ],
    parameters: {
        viewport: {
            defaultViewport: 'mobile1',
        },
    },
};
