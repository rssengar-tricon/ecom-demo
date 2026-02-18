/**
 * Groups line items by association-key and attaches add-ons to their parent items
 * 
 * @param {Array} lineItems - Raw line items from cart
 * @param {Object} productMetadata - Optional metadata for add-on products (with names and prices)
 * @param {String} currency - Currency code (e.g., 'USD')
 * @returns {Array} Transformed line items with addons array attached
 */
/**
 * Groups line items by association-key and attached add-ons to their parent items.
 * Support composite keys (association-key + delegate-rate) for precise grouping.
 * 
 * @param {Array} lineItems - Raw line items from cart
 * @param {Object} productMetadata - Optional metadata for fallback prices { productId: { price: number } }
 * @param {String} currency - Currency code (e.g., 'USD')
 * @returns {Array} Transformed line items with addons array attached
 */
export const groupLineItemsByAssociation = (lineItems, productMetadata = {}, currency = 'USD') => {
    if (!lineItems || !Array.isArray(lineItems)) {
        return [];
    }

    // Group by association-key and delegate-rate (like MiniBasket/BasketItem)
    const groupMap = {};
    const loose = [];

    lineItems.forEach(item => {
        const assocKey = item.custom?.fields?.['association-key'];
        const delegateRate = item.custom?.fields?.['delegate-rate'];
        let groupKey = null;

        if (assocKey && delegateRate) {
            groupKey = assocKey + '||' + delegateRate;
        } else if (assocKey) {
            groupKey = assocKey;
        }

        if (groupKey) {
            if (!groupMap[groupKey]) groupMap[groupKey] = [];
            groupMap[groupKey].push(item);
        } else {
            loose.push(item);
        }
    });

    // Build transformed line items
    const transformedLineItems = [];

    Object.values(groupMap).forEach(groupItems => {
        // Main item: with selected-option (legacy) or selected-options-list (new), or first pass, or first
        const PASS_PRODUCT_TYPE_ID = '245f0ef1-aa42-4822-aec3-b77791f57c56';
        
        let mainItem = groupItems.find(i =>
            i.custom?.fields?.['selected-option'] ||
            i.custom?.fields?.['selected-options-list']?.length > 0
        );
        
        // Fallback: if no item has selected-options-list, pick the first pass
        if (!mainItem) {
            mainItem = groupItems.find(i => i.productType?.id === PASS_PRODUCT_TYPE_ID);
        }
        
        // Final fallback: just pick the first item
        if (!mainItem) {
            mainItem = groupItems[0];
        }
        
        const addOns = groupItems.filter(i => i !== mainItem);

        // Add-ons for order summary
        const addons = addOns.map(addon => {
            const name = addon.name && typeof addon.name === 'object'
                ? (addon.name['en-US'] || Object.values(addon.name)[0])
                : addon.name;

            // Prioritize discounted price (Cart Discount > Product Discount > Original Price)
            // const discountedCentAmount = addon.discountedPrice?.value?.centAmount ||
            //     addon.price?.discounted?.value?.centAmount;
            // const price = discountedCentAmount !== undefined ? discountedCentAmount : (addon.price?.value?.centAmount || 0);
            const price = addon.price?.value?.centAmount || addon.totalPrice?.centAmount || 0;
            return {
                name,
                total: { centAmount: price, currencyCode: currency },
                // Keep price for compatibility if needed
                price: { centAmount: price, currencyCode: currency },
                priceData: addon.priceData,
                custom: addon.custom
            };
        });

        // Resolve main item price
        let mainItemPriceCents = 0;
        if (mainItem.price?.value?.centAmount) {
            mainItemPriceCents = mainItem.price.value.centAmount * (mainItem.quantity || 1);
        } else if (mainItem.totalPrice?.centAmount) {
            mainItemPriceCents = mainItem.totalPrice.centAmount;
        } else if (productMetadata[mainItem.productId]?.price) {
            mainItemPriceCents = Math.round(productMetadata[mainItem.productId].price * 100 * (mainItem.quantity || 1));
        }

        transformedLineItems.push({
            ...mainItem,
            localizedName: mainItem.name,
            productName: mainItem.name && typeof mainItem.name === 'object'
                ? (mainItem.name['en-US'] || mainItem.name['en-GB'] || Object.values(mainItem.name)[0])
                : mainItem.name,
            totalPrice: {
                centAmount: mainItemPriceCents,
                currencyCode: currency
            },
            price: {
                value: {
                    centAmount: mainItemPriceCents,
                    currencyCode: currency
                }
            },
            addons: addons.length > 0 ? addons : undefined
        });
    });

    // Add loose items as their own group
    loose.forEach(item => {
        const itemPriceCents = Math.round((item.price?.value?.centAmount || item.totalPrice?.centAmount || 0) * (item.quantity || 1));
        // Use unit price for display if possible, but total is safer for order summary

        transformedLineItems.push({
            ...item,
            localizedName: item.name,
            productName: item.name && typeof item.name === 'object'
                ? (item.name['en-US'] || item.name['en-GB'] || Object.values(item.name)[0])
                : item.name,
            totalPrice: {
                centAmount: itemPriceCents,
                currencyCode: currency
            },
            price: {
                value: {
                    // For loose items, we usually want unit price * qty or total. 
                    // cart-page logic yielded: (price || total) / qty. 
                    // Let's stick to what cart-page did to be safe: calculate unit price approximation
                    centAmount: itemPriceCents,
                    currencyCode: currency
                }
            },
            addons: undefined
        });
    });

    return transformedLineItems;
};

/**
 * Alternative: Groups line items and uses productMetadata for add-on details
 * This is useful when add-ons are referenced by ID in attachedAddOns field
 * 
 * @param {Array} lineItems - Raw line items from cart
 * @param {Object} productMetadata - Metadata with add-on product details { productId: { name, price } }
 * @param {String} currency - Currency code
 * @returns {Array} Transformed line items with addons array
 */
export const groupLineItemsWithMetadata = (lineItems, productMetadata = {}, currency = 'USD') => {
    if (!lineItems || !Array.isArray(lineItems)) {
        return [];
    }

    return lineItems.map(li => {
        let addons = [];

        // Check if item has attachedAddOns field
        if (li.custom?.fields?.attachedAddOns && Array.isArray(li.custom.fields.attachedAddOns)) {
            addons = li.custom.fields.attachedAddOns.map(id => {
                const details = productMetadata[id];
                if (!details) return null;

                return {
                    name: details.name,
                    total: {
                        centAmount: Math.round(details.price * 100),
                        currencyCode: currency
                    },
                    price: {
                        centAmount: Math.round(details.price * 100),
                        currencyCode: currency
                    }
                };
            }).filter(Boolean);
        }

        return {
            ...li,
            addons: addons.length > 0 ? addons : undefined
        };
    });
};

/**
 * Groups already transformed line items (with addons attached) by delegate-rate.
 * Used for purely visual grouping in Order Summaries.
 * 
 * @param {Array} items - Transformed line items (from groupLineItemsByAssociation)
 * @returns {Array} Array of groups: [{ key: 'Rate Name'|'Other', items: [...] }]
 */
export const groupItemsByDelegateRate = (items) => {
    if (!items || !Array.isArray(items)) return [];

    const groups = {};
    const otherItems = [];

    items.forEach(item => {
        // Check for delegate-rate in custom fields
        // Note: Transformed items might have 'custom' directly or nested
        // The structure from groupLineItemsByAssociation preserves 'custom' on the main item
        const rate = item.custom?.fields?.['delegate-rate'];

        if (rate) {
            if (!groups[rate]) {
                groups[rate] = [];
            }
            groups[rate].push(item);
        } else {
            otherItems.push(item);
        }
    });

    const result = [];

    // Add named groups first
    Object.keys(groups).forEach(rate => {
        result.push({
            key: rate,
            items: groups[rate]
        });
    });

    // Add loose/other items as a group if any exist
    if (otherItems.length > 0) {
        result.push({
            key: 'Other',
            items: otherItems
        });
    }

    return result;
};
