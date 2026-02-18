import { useContext, useEffect, useState, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
// @ts-ignore
import AppContext from '../../appContext';
// @ts-ignore
import { getCart, subscribeToCartUpdates } from '../../util/cartUtil';
import authService from '../../services/authService';
import LogoutpopUp from '../logout/LogoutpopUp';


import userIcon from '../../assets/icons/header/oneInformBar/user.svg';
import cartIcon from '../../assets/icons/header/oneInformBar/cart.svg';
import logoIcon from '../../assets/icons/header/oneInformBar/logo.svg';
import logoutIcon from '../../assets/icons/header/oneInformBar/logout.svg';
import MiniBasket from '../cart/mini-basket/MiniBasket';

const OneInformaBar = () => {
    // Cast the context to our type. Since AppContext is JS, we might need a cast or it will be any.
    // @ts-ignore
    const [context, setContext] = useContext(AppContext);
    const [cartCount, setCartCount] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const [showLogoutPopup, setShowLogoutPopup] = useState(false);

    // 1. Initial Auth Check (Matches PingLogin logic)
    useEffect(() => {
        const checkAuthStatus = async () => {
            setIsLoading(true);
            const userInfo = await authService.getUserInfo();
            setIsLoading(false);

            if (userInfo && !context.loggedIn) {
                setContext({
                    ...context,
                    loggedIn: true,
                    userInfo: userInfo,
                    authType: 'ping'
                });
            }
        };
        checkAuthStatus();
    }, []);

    // Close on click outside


    useEffect(() => {
        const updateCount = (cart) => {
            if (cart && cart.lineItems) {
                // Group items by association-key AND delegate-rate
                const groups = {};
                const looseItems = [];

                cart.lineItems.forEach(item => {
                    const assocKey = item.custom?.fields?.['association-key'];
                    const delegateRate = item.custom?.fields?.['delegate-rate'];
                    if (assocKey && delegateRate) {
                        const groupKey = assocKey + '||' + delegateRate;
                        if (!groups[groupKey]) groups[groupKey] = [];
                        groups[groupKey].push(item);
                    } else if (assocKey) {
                        // fallback: group by assocKey only if no delegateRate
                        if (!groups[assocKey]) groups[assocKey] = [];
                        groups[assocKey].push(item);
                    } else {
                        looseItems.push(item);
                    }
                });

                // Helper to identify if item is a pass (main item)
                const isPassProduct = (item) => {
                    const hasPassOptions = item.variant?.attributes?.some(attr => attr.name === 'pass-options');
                    const hasPassBenefits = item.variant?.attributes?.some(attr => attr.name === 'pass-benefits');
                    const hasSelectedOption = item.custom?.fields?.['selected-option'];
                    const hasSelectedOptionsList = item.custom?.fields?.['selected-options-list']?.length > 0;
                    return hasPassOptions || hasPassBenefits || hasSelectedOption || hasSelectedOptionsList;
                };

                // Count: Sum only main items' quantities (exclude add-ons)
                let count = 0;
                Object.values(groups).forEach(group => {
                    // Find main items in the group (pass products)
                    const mainItems = group.filter(item => isPassProduct(item));

                    // If no main items found (shouldn't happen, but fallback to first item)
                    const itemsToCount = mainItems.length > 0 ? mainItems : [group[0]];

                    // Sum quantities of main items only
                    itemsToCount.forEach(item => {
                        count += item.quantity || 0;
                    });
                });

                looseItems.forEach(item => {
                    count += item.quantity;
                });

                setCartCount(count);
            } else {
                setCartCount(0);
            }
        };

        const fetchMetadata = async () => {
            // Initial Fetch
            const cart = await getCart();
            updateCount(cart);


        };

        fetchMetadata();

        // Subscribe to updates (including clear events)
        const unsubscribe = subscribeToCartUpdates((cart) => {
            updateCount(cart);
        });

        return () => unsubscribe();
    }, []);



    // --- AUTH ACTIONS ---
    const handleLogin = async () => {
        setIsLoading(true);
        // Store current location for redirect after login
        const currentPath = window.location.pathname + window.location.search;
        localStorage.setItem('postLoginRedirect', currentPath);

        const url = await authService.getLoginUrl();
        window.location.href = url;
    };

    const handleLogout = async () => {
        setIsLoading(true);
        const result = await authService.logout();
        setIsLoading(false);

        if (result.needsConfirmation && result.hasActiveCart) {
            setShowLogoutPopup(true);
        } else {
            finalizeLogout();
        }
    };

    const finalizeLogout = () => {
        setContext({
            ...context,
            loggedIn: false,
            accessToken: null,
            userInfo: null,
            authType: null,
            cart: null
        });
        setShowLogoutPopup(false);

        // Use setTimeout to ensure state updates complete before redirect
        setTimeout(() => {
            const pathParts = window.location.pathname.split('/').filter(Boolean);
            const eventKey = pathParts.length > 0 ? pathParts[0] : 'event-sfr-west-2026';
            window.location.href = `/${eventKey}`;
        }, 100);
    };

    const performLogoutConfirm = async () => {
        setIsLoading(true);
        await authService.confirmLogout();
        setIsLoading(false);
        finalizeLogout();
    };

    const userName = context.userInfo?.given_name || 'User';

    const location = useLocation();
    // Extract eventKey from path: /eventKey/...
    // Default to 'event-sfr-west-2026' if not found (though currently root redirects there)
    const pathParts = location.pathname.split('/').filter(Boolean);

    let eventKey = pathParts.length > 0 ? pathParts[0] : 'event-sfr-west-2026';

    // Safety check: if eventKey is literally "undefined" or "null" (string) or reserved words
    const reservedWords = ['account', 'cart', 'checkout', 'store', 'shared-basket'];
    if (eventKey === 'undefined' || eventKey === 'null' || reservedWords.includes(eventKey)) {
        eventKey = 'event-sfr-west-2026';
    }

    return (
        <>
            <header className="bg-[#344054] text-white h-[36px] flex px-[20px] py-[8px] min-[576px]:px-[24px] min-[576px]:py-[8px] text-sm font-bold tracking-normal fixed top-0 w-full z-50">
                <div className="w-full max-w-[350px] min-[576px]:max-w-[1240px] mx-auto flex items-center justify-between">
                    {/* Left: Branding */}
                    <div className="flex items-center">
                        <NavLink to={`/${eventKey}`} end className={({ isActive }) => "no-underline bg-transparent"}>
                            <img src={logoIcon} alt="Informa" className="w-auto h-4" />
                        </NavLink>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex items-center h-full">



                        {/* User Action (Login or Welcome Message) */}
                        <div
                            onClick={!context.loggedIn ? handleLogin : undefined}
                            className="flex items-center px-[10px] md:px-[17px] border-r border-gray-600 h-[20px] cursor-pointer hover:text-gray-200 text-white"
                        >
                            <img src={userIcon} alt="User" className="w-6 h-6 md:w-[20px] md:h-[20px] md:mr-[4px]" />
                            <span className="hidden md:inline">
                                {context.loggedIn ? `Welcome ${userName}` : 'Log in'}
                            </span>
                        </div>

                        {/* Cart */}
                        {/* Cart */}
                        <div className={`flex items-center pl-[10px] md:pl-[17px] h-[20px] cursor-pointer hover:text-gray-200 relative no-underline text-white ${context.loggedIn ? 'pr-[10px] md:pr-[17px] border-r border-gray-600' : 'pr-0'}`}>
                            <MiniBasket eventKey={eventKey}>
                                <div className="relative">
                                    <img src={cartIcon} alt="Cart" className="w-6 h-6 md:w-[20px] md:h-[20px]" />
                                    {cartCount > 0 && (
                                        <span className="absolute top-[13px] -right-[3px] bg-[#DB0000] text-white text-[10px] font-bold w-[14px] h-[14px] rounded-full flex items-center justify-center text-center">
                                            {cartCount}
                                        </span>
                                    )}
                                </div>
                            </MiniBasket>
                        </div>

                        {/* Logout Action (Styled like menu item) */}
                        {context.loggedIn && (
                            <div
                                onClick={!isLoading ? handleLogout : undefined}
                                className={`flex items-center pl-[10px] md:pl-[17px] h-[20px] cursor-pointer hover:text-gray-200 transition-colors text-white ${isLoading ? 'opacity-50' : ''}`}
                                title={isLoading ? 'Logging out...' : 'Logout'}
                            >
                                <img src={logoutIcon} alt="Logout" className="w-6 h-6 md:w-[20px] md:h-[20px]" />
                            </div>
                        )}

                    </div>
                </div>

                <LogoutpopUp
                    isOpen={showLogoutPopup}
                    onConfirm={performLogoutConfirm}
                    onCancel={() => setShowLogoutPopup(false)}
                />
            </header>
            {/* Spacer to prevent content jump due to fixed header */}
            <div className="h-[36px]"></div>
        </>
    );
};

export default OneInformaBar;