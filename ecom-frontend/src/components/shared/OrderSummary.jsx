import { useNavigate, useParams, useLocation } from "react-router-dom";
import { useContext } from 'react';
import Button from "./Button";
import AppContext from '../../appContext';

const OrderSummary = ({ items, eventKey: propEventKey, onAction, onCheckout }) => {
    const navigate = useNavigate();
    const params = useParams();
    // @ts-ignore
    const [context] = useContext(AppContext);

    // Priority: Prop -> Params -> Location extraction -> Default
    const location = useLocation();
    const pathParts = location.pathname.split('/').filter(Boolean);
    const calculatedEventKey = pathParts.length > 0 ? pathParts[0] : 'event-sfr-west-2026';

    let eventKey = propEventKey || params.eventKey || calculatedEventKey;
    if (eventKey === 'undefined' || eventKey === 'null') {
        eventKey = 'event-sfr-west-2026';
    }

    const total = items.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    // Prefer item-provided currency/locale (already mapped from context), then context, then session
    const selectedCurrency = (items[0] && items[0].currencyCode)
        || context?.currency
        || sessionStorage.getItem('currency')
        || 'USD';
    const selectedLocale = (items[0] && items[0].locale)
        || context?.locale
        || sessionStorage.getItem('locale')
        || undefined;

    const handleCheckout = () => {
        if (onAction) onAction();

        if (onCheckout) {
            onCheckout();
            return;
        }

        // Check if user is logged in (same logic as cart page)
        const pingToken = sessionStorage.getItem('ping_access_token');
        const isLoggedIn = context?.loggedIn || !!pingToken;

        if (isLoggedIn) {
            navigate(`/${eventKey}/checkout`);
        } else {
            // Store the redirect path so user is redirected to checkout after login
            localStorage.setItem('postLoginRedirect', `/${eventKey}/checkout`);
            navigate(`/${eventKey}/account`);
        }
    };

    return (
        <div className="font-noto">
            <div className="flex justify-between items-baseline">
                <span className="text-sm text-gray-900 font-medium">Total:</span>
                <span className="text-[16px] font-semibold leading-[24px] text-[#182230] text-right">{
                    new Intl.NumberFormat(selectedLocale, {
                        style: 'currency',
                        currency: selectedCurrency,
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                    }).format(total)
                }</span>
            </div>

            <div className="text-right mt-1 mb-[16px]">
                <p className="text-[12px] text-[#667085] font-normal leading-[18px] mb-0">+ tax and discount</p>
                <p className="text-[12px] text-[#667085] font-normal leading-[18px] mb-0">applied at checkout</p>
            </div>

            <div className="flex gap-3">
                <Button
                    variant="secondary"
                    onClick={() => {
                        if (onAction) onAction();
                        navigate(`/${eventKey}/cart`);
                    }}
                    className="flex-1 h-[40px] flex items-center justify-center"
                >
                    View Full Basket
                </Button>

                <Button
                    variant="primary"
                    onClick={handleCheckout}
                    className="flex-1 h-[40px] flex items-center justify-center"
                    disabled={items.length === 0}
                >
                    Checkout
                </Button>
            </div>
        </div>
    );
};

export default OrderSummary;