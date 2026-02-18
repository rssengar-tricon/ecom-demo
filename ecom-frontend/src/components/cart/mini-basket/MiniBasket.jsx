import { useState, useRef, useEffect, useCallback, useContext } from "react";
import { useNavigate, useParams } from "react-router-dom";
import LineItem from "../../shared/LineItem";
import OrderSummary from "../../shared/OrderSummary";
import { useMiniBasketData } from "../../../hooks/useMiniBasketData";
// @ts-ignore
import { updateCart, getCart } from "../../../util/cartUtil";
import { cartService } from "../../../services/cartService";
import AppContext from "../../../appContext";
import SecureIcon from '../../../assets/icons/header/checkout/secure.svg';
import MastercardIcon from '../../../assets/icons/cards/Mastercard.svg';
import AmexIcon from '../../../assets/icons/cards/Amex.svg';
import VisaIcon from '../../../assets/icons/cards/Visa.svg';
import ReceiptIcon from '../../../assets/icons/mini-basket/Receipt.svg';
import CartDark from '../../../assets/icons/mini-basket/CartDark.svg';

const Basket = ({ children, items: propItems, isOpen, eventKey }) => {
    const [open, setOpen] = useState(false);
    const { items: hookItems, cart: hookCart } = useMiniBasketData();
    const items = propItems || hookItems;
    const containerRef = useRef(null);
    const dropdownRef = useRef(null);
    const navigate = useNavigate();
    const params = useParams();
    const resolvedEventKey = eventKey || params.eventKey || 'event-sfr-west-2026';
    const [context] = useContext(AppContext);
    
    // Track which line item groups are currently being updated to prevent race conditions
    const [updatingItems, setUpdatingItems] = useState(new Set());

    // Helper function to format price
    const formatPrice = (amount) => {
        const currency = context?.currency || sessionStorage.getItem('currency') || 'USD';
        const locale = context?.locale || sessionStorage.getItem('locale') || 'en-US';
        return new Intl.NumberFormat(locale, {
            style: 'currency',
            currency: currency,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(amount);
    };

    // Calculate subtotal - use totalPrice from backend which includes multi-buy discounts
    // rather than recalculating from item.price * quantity
    const subtotal = items.reduce((sum, item) => {
        const itemTotal = item.totalPrice?.centAmount ? (item.totalPrice.centAmount / 100) : (item.price * item.quantity);
        return sum + itemTotal;
    }, 0);

    // Checkout handler - uses same logic as CartPage checkout for consistency
    const handleCheckout = () => {
        setOpen(false);
        // Check if user is logged in
        const pingToken = sessionStorage.getItem('ping_access_token');
        const isLoggedIn = context?.loggedIn || !!pingToken;

        if (!isLoggedIn) {
            // Store the redirect path explicitly and pass it via URL as a backup
            const redirectPath = `/${resolvedEventKey}/checkout`;
            console.log('Basket: Redirecting to', redirectPath);
            localStorage.setItem('postLoginRedirect', redirectPath);
            navigate(`/${resolvedEventKey}/account?returnUrl=${encodeURIComponent(redirectPath)}`);
        } else {
            // Navigate to checkout page for Stripe payment
            navigate(`/${resolvedEventKey}/checkout`);
        }
    };

    // Listen for custom event to open Basket
    useEffect(() => {
        const handleOpenBasket = () => {
            setOpen(true);
        };

        window.addEventListener('openBasket', handleOpenBasket);
        return () => {
            window.removeEventListener('openBasket', handleOpenBasket);
        };
    }, []);

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    // Prevent background scroll when hovering  basket (but allow scroll outside)
    useEffect(() => {
        const el = dropdownRef.current;
        if (!el) return;

        const handleWheel = (e) => {
            // Check if we are scrolling inside the scrollable items area
            const scrollable = el.querySelector('.-basket-scrollable');
            if (scrollable && scrollable.contains(e.target)) {
                // Always prevent background scroll, even when items area reaches scroll limits
                e.stopPropagation();

                // Check if we've reached scroll limits
                const { scrollTop, scrollHeight, clientHeight } = scrollable;
                const isAtTop = scrollTop === 0;
                const isAtBottom = scrollTop + clientHeight >= scrollHeight - 1;

                // Prevent background scroll when at limits
                if ((isAtTop && e.deltaY < 0) || (isAtBottom && e.deltaY > 0)) {
                    e.preventDefault();
                }
                return;
            }

            // For Header/Footer/other parts of  basket, prevent scroll from bubbling to body
            e.preventDefault();
            e.stopPropagation();
        };

        el.addEventListener('wheel', handleWheel, { passive: false });

        return () => {
            el.removeEventListener('wheel', handleWheel);
        };
    }, [open, isOpen]);

    const handleDelete = useCallback(async (lineItemId) => {
        await updateCart({
            action: 'removeLineItem',
            lineItemId: lineItemId
        });
    }, []);

    const handleIncrement = useCallback(async (lineItemId) => {
        console.log('[MiniBasket handleIncrement] Called for lineItemId:', lineItemId);
        const cart = hookCart || await getCart();
        if (!cart) {
            console.error('[MiniBasket handleIncrement] No cart available');
            return;
        }

        const lineItem = cart.lineItems.find((item) => item.id === lineItemId);
        if (!lineItem) {
            console.error('[MiniBasket handleIncrement] Line item not found:', lineItemId);
            return;
        }

        console.log('[MiniBasket handleIncrement] Current quantity:', lineItem.quantity, '-> New quantity:', lineItem.quantity + 1);
        console.log('[MiniBasket handleIncrement] Line item name:', lineItem.name);

        const action = {
            action: 'changeLineItemQuantity',
            lineItemId: lineItemId,
            quantity: lineItem.quantity + 1
        };

        if (lineItem.priceMode === 'ExternalPrice') {
            action.externalPrice = lineItem.price.value;
            console.log('[MiniBasket handleIncrement] Using external price:', lineItem.price.value);
        }

        console.log('[MiniBasket handleIncrement] Calling updateCart with action:', JSON.stringify(action));
        const result = await updateCart(action, cart);
        console.log('[MiniBasket handleIncrement] updateCart completed, result:', result ? 'success' : 'failed');
    }, [hookCart]);

    const handleDecrement = useCallback(async (lineItemId) => {
        const cart = hookCart || await getCart();
        if (!cart) return;

        const lineItem = cart.lineItems.find((item) => item.id === lineItemId);
        if (!lineItem) return;

        if (lineItem.quantity > 1) {
            const action = {
                action: 'changeLineItemQuantity',
                lineItemId: lineItemId,
                quantity: lineItem.quantity - 1
            };

            if (lineItem.priceMode === 'ExternalPrice') {
                action.externalPrice = lineItem.price.value;
            }

            await updateCart(action, cart);
        } else {
            // If quantity is 1, decrementing removes it
            await updateCart({
                action: 'removeLineItem',
                lineItemId: lineItemId
            }, cart);
        }
    }, [hookCart]);

    // Grouping Logic
    const { groups, looseItems } = (() => {
        const g = {};
        const l = [];
        items.forEach(item => {
            const assocKey = item.custom?.fields?.['association-key'];
            const delegateRate = item.custom?.fields?.['delegate-rate'];
            if (assocKey && delegateRate) {
                const groupKey = assocKey + '||' + delegateRate;
                if (!g[groupKey]) g[groupKey] = [];
                g[groupKey].push(item);
            } else if (assocKey) {
                // fallback: group by assocKey only if no delegateRate
                if (!g[assocKey]) g[assocKey] = [];
                g[assocKey].push(item);
            } else {
                l.push(item);
            }
        });
        return { groups: g, looseItems: l };
    })();

    // Helper for group actions
    const handleGroupDelete = async (groupItems) => {
        // Helper to identify if item is a pass (main item)
        const isPassProduct = (item) => {
            const hasPassOptions = item.variant?.attributes?.some(attr => attr.name === 'pass-options');
            const hasPassBenefits = item.variant?.attributes?.some(attr => attr.name === 'pass-benefits');
            const hasSelectedOption = item.custom?.fields?.['selected-option'];
            const hasSelectedOptionsList = item.custom?.fields?.['selected-options-list']?.length > 0;
            return hasPassOptions || hasPassBenefits || hasSelectedOption || hasSelectedOptionsList;
        };

        const mainItem = groupItems.find(i => isPassProduct(i)) || groupItems[0];
        const addOns = groupItems.filter(i => i !== mainItem);

        await cartService.removeItem({
            mainItem,
            addOns
        });
    };

    const handleGroupIncrement = async (groupItems) => {
        console.log('[MiniBasket handleGroupIncrement] Called for group, items count:', groupItems.length);
        console.log('[MiniBasket handleGroupIncrement] Group items:', groupItems.map(i => ({ id: i.id, name: i.name, qty: i.quantity })));
        
        // Generate unique key for this group using association-key (same as grouping logic)
        const firstItem = groupItems[0];
        const assocKey = firstItem.custom?.fields?.['association-key'];
        const delegateRate = firstItem.custom?.fields?.['delegate-rate'];
        const groupKey = assocKey && delegateRate 
            ? `${assocKey}||${delegateRate}` 
            : assocKey || groupItems.map(i => i.id).sort().join('_');
        
        // Prevent concurrent updates to the same item group
        if (updatingItems.has(groupKey)) {
            console.log('[MiniBasket handleGroupIncrement] Update already in progress for group:', groupKey);
            return;
        }
        
        // Mark this group as updating
        setUpdatingItems(prev => new Set(prev).add(groupKey));
        
        try {
            // Use cartService.updateQuantity to trigger multi-buy discount recalculation
            const cart = hookCart || await getCart();
            if (!cart) {
                console.error('[MiniBasket handleGroupIncrement] No cart available');
                return;
            }

        // Helper to identify if item is a pass (main item)
        const isPassProduct = (item) => {
            const hasPassOptions = item.variant?.attributes?.some(attr => attr.name === 'pass-options');
            const hasPassBenefits = item.variant?.attributes?.some(attr => attr.name === 'pass-benefits');
            const hasSelectedOption = item.custom?.fields?.['selected-option'];
            const hasSelectedOptionsList = item.custom?.fields?.['selected-options-list']?.length > 0;
            return hasPassOptions || hasPassBenefits || hasSelectedOption || hasSelectedOptionsList;
        };

        // Multi-buy discount creates multiple line items with different prices (e.g., qty 3 @ $3000 + qty 1 @ $2500).
        // We must sum ALL main item quantities to get the true total for increment operations.
        const mainItems = groupItems.filter(i => isPassProduct(i));
        const currentTotalQty = mainItems.reduce((sum, i) => sum + (i.quantity || 0), 0);
        const newQuantity = currentTotalQty + 1;
        
        // Use first main item as representative (contains product info, association-key, etc.)
        const representativeMainItem = mainItems[0];
        console.log('[MiniBasket handleGroupIncrement] Main items found:', mainItems.length, 'currentTotalQty:', currentTotalQty, 'newQty:', newQuantity);

        const contextItem = {
            mainItem: representativeMainItem,
            addOns: groupItems.filter(i => !mainItems.includes(i))
        };
        console.log('[MiniBasket handleGroupIncrement] Context item addOns count:', contextItem.addOns.length);
        console.log('[MiniBasket handleGroupIncrement] Calling cartService.updateQuantity');
        
        const result = await cartService.updateQuantity(contextItem, newQuantity, cart);
        console.log('[MiniBasket handleGroupIncrement] cartService.updateQuantity completed successfully');
        return result;
    } catch (error) {
        console.error('[MiniBasket handleGroupIncrement] Error:', error);
        throw error;
    } finally {
        // Always remove the updating flag, even if the request fails
        setUpdatingItems(prev => {
            const next = new Set(prev);
            next.delete(groupKey);
            return next;
        });
    }
};

    const handleGroupDecrement = async (groupItems) => {
        // Generate unique key for this group using association-key (same as grouping logic)
        const firstItem = groupItems[0];
        const assocKey = firstItem.custom?.fields?.['association-key'];
        const delegateRate = firstItem.custom?.fields?.['delegate-rate'];
        const groupKey = assocKey && delegateRate 
            ? `${assocKey}||${delegateRate}` 
            : assocKey || groupItems.map(i => i.id).sort().join('_');
        
        // Prevent concurrent updates to the same item group
        if (updatingItems.has(groupKey)) {
            console.log('[MiniBasket handleGroupDecrement] Update already in progress for group:', groupKey);
            return;
        }
        
        // Mark this group as updating
        setUpdatingItems(prev => new Set(prev).add(groupKey));
        
        try {
            // Helper to identify if item is a pass (main item)
            const isPassProduct = (item) => {
                const hasPassOptions = item.variant?.attributes?.some(attr => attr.name === 'pass-options');
                const hasPassBenefits = item.variant?.attributes?.some(attr => attr.name === 'pass-benefits');
                const hasSelectedOption = item.custom?.fields?.['selected-option'];
                const hasSelectedOptionsList = item.custom?.fields?.['selected-options-list']?.length > 0;
                return hasPassOptions || hasPassBenefits || hasSelectedOption || hasSelectedOptionsList;
            };

            // Multi-buy discount creates multiple line items. Sum ALL main item quantities.
            // Backend handles LIFO removal (removes from newest/discounted items first).
            const mainItems = groupItems.filter(i => isPassProduct(i));
            const currentTotalQty = mainItems.reduce((sum, i) => sum + (i.quantity || 0), 0);

            if (currentTotalQty > 1) {
                const cart = hookCart || await getCart();
                if (!cart) return;

                // Use first main item as representative
                const representativeMainItem = mainItems[0];
                const contextItem = {
                    mainItem: representativeMainItem,
                    addOns: groupItems.filter(i => !mainItems.includes(i))
                };

                const newQuantity = currentTotalQty - 1;
                await cartService.updateQuantity(contextItem, newQuantity, cart);
            } else {
                // Remove entire group when quantity reaches 0
                await cartService.removeItem({
                    mainItem: mainItems[0],
                    addOns: groupItems.filter(i => !mainItems.includes(i))
                });
            }
        } catch (error) {
            console.error('[MiniBasket handleGroupDecrement] Error:', error);
            throw error;
        } finally {
            // Always remove the updating flag, even if the request fails
            setUpdatingItems(prev => {
                const next = new Set(prev);
                next.delete(groupKey);
                return next;
            });
        }
    };

    // Calculate display count (sum only main items' quantities, not add-ons)
    const groupedCount = (() => {
        // Helper to identify if item is a pass (main item)
        const isPassProduct = (item) => {
            const hasPassOptions = item.variant?.attributes?.some(attr => attr.name === 'pass-options');
            const hasPassBenefits = item.variant?.attributes?.some(attr => attr.name === 'pass-benefits');
            const hasSelectedOption = item.custom?.fields?.['selected-option'];
            const hasSelectedOptionsList = item.custom?.fields?.['selected-options-list']?.length > 0;
            return hasPassOptions || hasPassBenefits || hasSelectedOption || hasSelectedOptionsList;
        };

        let count = 0;
        Object.values(groups).forEach(group => {
            // Find main items in the group (those that are pass products)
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
        return count;
    })();

    return (
        <div className="relative" ref={containerRef}>
            {/* Basket Button / Trigger */}
            <div
                onClick={async () => {
                    const cart = await getCart();
                    if (!cart || !cart.lineItems || cart.lineItems.length === 0) {
                        navigate(`/${resolvedEventKey}/cart`);
                    } else {
                        setOpen(!open);
                    }
                }}
                className="cursor-pointer"
            >
                {children}
            </div>

            {/* Dropdown - Desktop Only */}
            {(open || isOpen) && (
                <div ref={dropdownRef} className="hidden md:block absolute -right-[17px] top-full mt-3 w-[350px] bg-white rounded-[12px] shadow-xl border border-gray-200 z-50 text-black">
                    {/* Arrow - Positioned 12px from right edge */}
                    <div className="absolute -top-[8px] right-[20px] w-4 h-4 bg-white transform rotate-45 border-l border-t border-gray-200 z-50"></div>

                    <div className="relative z-10 bg-white rounded-[12px]">
                        {/* Header */}
                        <div className="px-[12px] py-[12px] border-b border-gray-200">
                            <h3 className="text-sm font-semibold text-[#182230] mb-0">
                                Basket <span className="font-normal text-gray-500">({groupedCount} {groupedCount > 1 ? 'Items' : 'item'})</span>
                            </h3>
                        </div>

                        {/* Items - Dynamic height area, scrollable when content exceeds max height */}
                        <div className={`max-h-[200px] overflow-y-auto px-[12px] -basket-scrollable ${items.length === 0 ? 'h-[120px] py-0' : 'py-[12px]'}`}>
                            {items.length === 0 ? (
                                <div className="h-full flex items-center justify-center">
                                    <p className="text-gray-500 text-sm mb-0">Your basket is empty</p>
                                </div>
                            ) : (
                                <div className="flex flex-col gap-[12px]">
                                    {/* Render Groups Organized by Delegate Rate */}
                                    {(() => {
                                        // 1. Group by Delegate Rate
                                        const groupsList = Object.entries(groups).map(([k, v]) => ({ key: k, items: v }));
                                        const byRate = {};

                                        groupsList.forEach(g => {
                                            const mainItem = g.items.find(i => i.custom?.fields?.['selected-option']) || g.items[0];
                                            const rate = mainItem.custom?.fields?.['delegate-rate'];
                                            const key = rate || 'Other';

                                            if (!byRate[key]) byRate[key] = [];
                                            byRate[key].push(g);
                                        });

                                        // 2. Render
                                        return Object.entries(byRate).map(([rateName, rateGroups]) => (
                                            <div key={rateName} className="flex flex-col gap-[12px]">
                                                {/* Header */}
                                                {rateName !== 'Other' && (
                                                    <div className="font-sans font-normal text-[12px] leading-[18px] text-[#667085] mt-1 mb-[-4px]">
                                                        Attendee Type: {rateName}
                                                    </div>
                                                )}

                                                {rateGroups.map(({ key, items: groupItems }) => {
                                                    // Helper to identify if item is a pass (main item)
                                                    const isPassProduct = (item) => {
                                                        const hasPassOptions = item.variant?.attributes?.some(attr => attr.name === 'pass-options');
                                                        const hasPassBenefits = item.variant?.attributes?.some(attr => attr.name === 'pass-benefits');
                                                        const hasSelectedOption = item.custom?.fields?.['selected-option'];
                                                        const hasSelectedOptionsList = item.custom?.fields?.['selected-options-list']?.length > 0;
                                                        return hasPassOptions || hasPassBenefits || hasSelectedOption || hasSelectedOptionsList;
                                                    };

                                                    // Find the primary main item first to identify the group type
                                                    const mainItem = groupItems.find(i => isPassProduct(i)) || groupItems[0];

                                                    // Find all main items (pass products) in this group
                                                    const allMainItems = groupItems.filter(i => isPassProduct(i));

                                                    // If no explicit main items found (fallback), use first item
                                                    const effectiveMainItems = allMainItems.length > 0 ? allMainItems : [groupItems[0]];
                                                    const effectiveMainItem = effectiveMainItems[0];

                                                    // Sum quantities
                                                    const totalQuantity = effectiveMainItems.reduce((sum, i) => sum + i.quantity, 0);

                                                    // Identify Addons (Everything else)
                                                    // Exclude IDs present in effectiveMainItems
                                                    const mainIds = new Set(effectiveMainItems.map(i => i.id));
                                                    const addOnItems = groupItems.filter(i => !mainIds.has(i.id));

                                                    // Construct Composite Item
                                                    const compositeItem = {
                                                        ...effectiveMainItem,
                                                        quantity: totalQuantity, // Show merged quantity
                                                        startDate: effectiveMainItem.variant?.attributes?.find(a => a.name === 'pass-validity-start-date' || a.name === 'passValidityStartDate')?.value
                                                            || effectiveMainItem.variant?.attributes?.find(a => a.name === 'event-start-date' || a.name === 'eventStartDate')?.value
                                                            || effectiveMainItem.custom?.fields?.startDate
                                                            || effectiveMainItem.startDate,
                                                        endDate: effectiveMainItem.variant?.attributes?.find(a => a.name === 'pass-validity-end-date' || a.name === 'passValidityEndDate')?.value
                                                            || effectiveMainItem.variant?.attributes?.find(a => a.name === 'event-end-date' || a.name === 'eventEndDate')?.value
                                                            || effectiveMainItem.custom?.fields?.endDate
                                                            || effectiveMainItem.endDate,
                                                        totalPrice: {
                                                            centAmount: groupItems.reduce((sum, i) => sum + (i.totalPrice?.centAmount || 0), 0),
                                                            currencyCode: effectiveMainItem.totalPrice?.currencyCode || 'USD'
                                                        },
                                                        addOns: [...new Set(addOnItems.map(i => {
                                                            if (!i.name) return 'Add-on';
                                                            if (typeof i.name === 'string') return i.name;
                                                            if (i.name['en-US']) return i.name['en-US'];
                                                            const currentLoc = sessionStorage.getItem('locale');
                                                            if (currentLoc && i.name[currentLoc]) return i.name[currentLoc];
                                                            const values = Object.values(i.name);
                                                            return values.length > 0 ? values[0] : 'Add-on';
                                                        }))].sort(),
                                                    };

                                                    // Check if this group is currently being updated (using association key)
                                                    const firstItem = groupItems[0];
                                                    const assocKey = firstItem.custom?.fields?.['association-key'];
                                                    const delegateRate = firstItem.custom?.fields?.['delegate-rate'];
                                                    const groupKey = assocKey && delegateRate 
                                                        ? `${assocKey}||${delegateRate}` 
                                                        : assocKey || groupItems.map(i => i.id).sort().join('_');
                                                    const isUpdating = updatingItems.has(groupKey);

                                                    return (
                                                        <LineItem
                                                            key={`group-${key}`}
                                                            item={compositeItem}
                                                            currencyCode={mainItem.currencyCode || sessionStorage.getItem('currency') || 'USD'}
                                                            locale={mainItem.locale || sessionStorage.getItem('locale') || 'en-US'}
                                                            onDelete={() => handleGroupDelete(groupItems)}
                                                            onIncrement={() => handleGroupIncrement(groupItems)}
                                                            onDecrement={() => handleGroupDecrement(groupItems)}
                                                            isUpdating={isUpdating}
                                                        />
                                                    );
                                                })}
                                            </div>
                                        ));
                                    })()}

                                    {/* Render Loose Items */}
                                    {looseItems.map((item) => (
                                        <LineItem
                                            key={item.id}
                                            item={item}
                                            currencyCode={item.currencyCode || sessionStorage.getItem('currency') || 'USD'}
                                            locale={item.locale || sessionStorage.getItem('locale') || 'en-US'}
                                            onDelete={handleDelete}
                                            onIncrement={handleIncrement}
                                            onDecrement={handleDecrement}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Summary */}
                        <div className="border-t border-gray-200 px-[12px] py-[12px]">
                            <OrderSummary
                                items={items}
                                eventKey={eventKey}
                                onAction={() => setOpen(false)}
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* Mobile View - Bottom Sheet */}
            {(open || isOpen) && (
                <div className="md:hidden fixed bottom-0 left-0 right-0 w-full bg-[#F9FAFB] z-[60] border-t border-[#EAECF0] p-[20px] pb-[max(20px,env(safe-area-inset-bottom))] flex flex-col gap-0 box-border">
                    {/* Row 1: Sub Total + Price */}
                    <div className="flex justify-between items-center w-full h-[26px] mb-0">
                        <span className="font-noto font-semibold text-[14px] leading-[20px] text-[#182230]">Sub Total:</span>
                        <span className="font-noto font-semibold text-[18px] leading-[26px] text-[#182230] text-right">{formatPrice(subtotal)}</span>
                    </div>

                    {/* Row 2: Tax Text */}
                    <div className="text-left text-[12px] text-[#667085] font-noto font-normal leading-[18px] mb-[12px]">
                        + tax and discount applied at checkout
                    </div>

                    {/* Row 3: Buttons (Stacked) */}
                    <div className="flex flex-col gap-[8px] w-full">
                        <button
                            onClick={handleCheckout}
                            className="w-full h-[40px] bg-[#030407] text-white rounded-[6px] font-bold font-noto flex items-center justify-center gap-[6px] text-[12px] leading-[18px]"
                        >
                            <span className="text-[12px] font-bold text-white">Checkout</span>
                            <img src={SecureIcon} alt="Secure" className="w-[20px] h-[20px] brightness-0 invert" />
                        </button>
                        <button
                            onClick={() => {
                                setOpen(false);
                                navigate(`/${eventKey}/cart`);
                            }}
                            className="w-full h-[40px] bg-white text-[#101828] border border-[#667085] rounded-[6px] font-bold font-noto flex items-center justify-center gap-[6px] text-[12px] leading-[18px]"
                        >
                            <span className="text-[12px] font-bold text-[#101828]">View Full Basket</span>
                            <img src={CartDark} alt="" className="w-[20px] h-[20px]" />
                        </button>
                    </div>

                    {/* Row 4: We Accept Icons (Centered) */}
                    <div className="flex items-center justify-center gap-[12px] mt-[16px] h-[24px]">
                        <span className="text-[12px] text-[#667085] font-noto font-normal leading-[18px]">We accept:</span>
                        <div className="flex gap-[4px]">
                            <img src={MastercardIcon} alt="Mastercard" className="w-[23px] h-[16px]" />
                            <img src={AmexIcon} alt="Amex" className="w-[23px] h-[16px]" />
                            <img src={VisaIcon} alt="Visa" className="w-[23px] h-[16px]" />
                            <div className="w-[23px] h-[16px] border border-gray-200 rounded-[2px] flex items-center justify-center bg-white">
                                <img src={ReceiptIcon} alt="Invoice" className="h-[10px] w-auto" />
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Basket;
