import { useState, useEffect, useContext, useRef } from "react";
import AppContext from '../appContext';
// @ts-ignore
import { getCart, subscribeToCartUpdates, getProductsByIds } from "../util/cartUtil";

export const useMiniBasketData = () => {
    const [items, setItems] = useState([]);
    const lastCartRef = useRef(null);
    const addOnNamesRef = useRef({});
    // Consume global context so currency/locale changes propagate immediately
    const [context] = useContext(AppContext);

    const updateItemsFromCart = async (cart) => {
        console.log('[useMiniBasketData updateItemsFromCart] Called with cart:', cart?.id, 'lineItems:', cart?.lineItems?.length);
        console.log('[useMiniBasketData updateItemsFromCart] Cart lineItems quantities:', cart?.lineItems?.map(li => ({ id: li.id, qty: li.quantity, name: li.name })));
        lastCartRef.current = cart;
        if (cart && cart.lineItems) {
            // 1. Identify IDs from attachedAddOns
            const allAddOnIds = new Set();
            cart.lineItems.forEach(item => {
                if (item.custom?.fields?.attachedAddOns) {
                    item.custom.fields.attachedAddOns.forEach(id => allAddOnIds.add(id));
                }
            });

            // 2. Fetch missing names
            const missingIds = Array.from(allAddOnIds).filter(id => !addOnNamesRef.current[id]);

            if (missingIds.length > 0) {
                const products = await getProductsByIds(missingIds);
                products.forEach(p => {
                    const name = p.masterData.current.name[context?.locale || 'en-US'] || Object.values(p.masterData.current.name)[0];
                    addOnNamesRef.current[p.id] = name;
                });
            }

            const mappedItems = cart.lineItems.map((item) => {
                const priceObj = item.price.discounted ? item.price.discounted.value : item.price.value;
                // Always favor selected currency for display; fall back to line-item currency if needed
                const currencyCode = context?.currency
                    || sessionStorage.getItem('currency')
                    || item.totalPrice?.currencyCode
                    || priceObj?.currencyCode
                    || 'USD';
                const passType = item.custom?.fields?.passType;

                let resolvedAddOns = [];
                if (item.custom?.fields?.attachedAddOns) {
                    resolvedAddOns = item.custom.fields.attachedAddOns.map(id => addOnNamesRef.current[id]).filter(Boolean);
                }

                // Extract validity dates from attributes or custom fields
                const attributes = item.variant?.attributes || [];
                const getAttributeValue = (name) => {
                    const attr = attributes.find(a => a.name === name);
                    if (attr) return Array.isArray(attr.value) ? attr.value[0] : attr.value;
                    // Fallback to custom fields
                    return item.custom?.fields?.[name];
                };

                const startDate = getAttributeValue('pass-validity-start-date') || getAttributeValue('passValidityStartDate') || getAttributeValue('StartDate') || getAttributeValue('startDate');
                const endDate = getAttributeValue('pass-validity-end-date') || getAttributeValue('passValidityEndDate') || getAttributeValue('EndDate') || getAttributeValue('endDate');

                return {
                    id: item.id,
                    title: (item.name["en-US"] || item.name["en"]) + (passType ? ` ${passType}` : ""),
                    name: item.name, // Preserving raw localized name for MiniBasket grouping
                    quantity: item.quantity,
                    price: priceObj.centAmount / 100,
                    locale: context?.locale || sessionStorage.getItem('locale') || undefined,
                    currencyCode,
                    custom: item.custom,
                    variant: item.variant, // Preserve variant for pass product detection
                    totalPrice: item.totalPrice,
                    addOns: resolvedAddOns,
                    startDate,
                    endDate
                };
            });
            console.log('[useMiniBasketData updateItemsFromCart] Mapped items count:', mappedItems.length);
            console.log('[useMiniBasketData updateItemsFromCart] Mapped items quantities:', mappedItems.map(i => ({ id: i.id, qty: i.quantity, name: i.name })));
            setItems(mappedItems);
            console.log('[useMiniBasketData updateItemsFromCart] setItems called');
        } else {
            console.log('[useMiniBasketData updateItemsFromCart] No cart or lineItems, clearing items');
            setItems([]);
        }
    };

    useEffect(() => {
        const fetchCart = async () => {
            const cart = await getCart();
            updateItemsFromCart(cart);
        };

        fetchCart();

        // Subscribe to real-time updates
        const unsubscribe = subscribeToCartUpdates((cart) => {
            updateItemsFromCart(cart);
        });

        return () => unsubscribe();
    }, []);

    // Re-render items with latest context currency/locale without needing a reload
    useEffect(() => {
        if (lastCartRef.current) {
            updateItemsFromCart(lastCartRef.current);
        }
    }, [context?.currency, context?.locale]);

    return { items, cart: lastCartRef.current };
};
