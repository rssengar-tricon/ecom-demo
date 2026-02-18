import { getCart, updateCart, addToCart, addItemsToCart, emitCartUpdate } from '../util/cartUtil';
import * as api from '../core/api';
import { CART_UPDATE, CART_SYNC_PRICES } from '../constants/api';
import { generateAssociationKey } from '../util/keyUtil';

export const cartService = {
    /**
     * Fetch the active cart
     * The backend (CartMapper) now handles all grouping and logic.
     * We just return the cart view directly.
     */
    fetchActiveCart: async () => {
        try {
            const cart = await getCart();
            return cart;
        } catch (error) {
            console.error('Error fetching cart:', error);
            return null;
        }
    },

    // Add Item (Wrapper)
    addToCart: async (productId, variantId, custom, quantity, externalPrice) => {
        return await addToCart(productId, variantId, custom, quantity, externalPrice);
    },

    // Batch Add Items (Wrapper)
    addItemsToCart: async (items) => {
        return await addItemsToCart(items);
    },

    /**
     * Update quantity for a cart item or group
     * Uses the backend updateItem endpoint which properly handles multi-buy discount recalculation
     * 
     * @param {Object} contextItem - Group object with mainItem and addOns, or single LineItem
     * @param {number} newQuantity - Target quantity (must be positive)
     * @returns {Promise<Object>} Updated cart
     * @throws {Error} If quantity is invalid or would result in negative values
     */
    updateQuantity: async (contextItem, newQuantity, existingCart = null) => {
        // Validation: Ensure newQuantity is positive
        if (!newQuantity || newQuantity < 0) {
            console.error('[cartService.updateQuantity] Invalid quantity:', newQuantity);
            throw new Error('Invalid quantity: must be a positive number');
        }

        // Get the association key from the context item
        let associationKey;
        if (contextItem.mainItem) {
            // It's a group - get association key from main item
            associationKey = contextItem.mainItem.custom?.fields?.['association-key'];
        } else if (contextItem.id) {
            // It's a single item
            associationKey = contextItem.custom?.fields?.['association-key'];
        }

        if (!associationKey) {
            console.error('[cartService.updateQuantity] No association key found! contextItem:', contextItem);
            throw new Error('No association key found for item');
        }

        const requestBody = {
            cartId: existingCart.id,
            associationKey: associationKey,
            quantity: newQuantity
        };

        // Use the backend updateItem endpoint which handles multi-buy discount recalculation
        const res = await api.post(CART_UPDATE, requestBody);

        if (!res.ok) {
            const errorText = await res.text();
            console.error('[cartService.updateQuantity] Error response:', errorText);
            throw new Error(`Failed to update cart: ${res.status}`);
        }

        const updatedCart = await res.json();
        emitCartUpdate(updatedCart);
        return updatedCart;
    },

    // Remove Item (Smart Group Remove)
    removeItem: async (contextItem, existingCart = null) => {
        const actions = [];

        if (contextItem.mainItem && Array.isArray(contextItem.addOns)) {
            // Remove Main + Add-ons
            const itemsToRemove = [contextItem.mainItem, ...contextItem.addOns];
            itemsToRemove.forEach(item => {
                actions.push({
                    action: 'removeLineItem',
                    lineItemId: item.id
                });
            });
        } else if (contextItem.id) {
            actions.push({
                action: 'removeLineItem',
                lineItemId: contextItem.id
            });
        }

        return await updateCart(actions, existingCart);
    },

    // Configure Add-ons (The complex one)
    // selectedAddOns: Array of full Product objects that SHOULD be in the cart
    // availableAddOns: Array of full Product objects that ARE available options
    // selectedOption: The newly selected option (string or object with name property)
    // fullCart: The complete cart object for detecting duplicates
    configureAddOns: async (group, selectedAddOns, availableAddOns, selectedOption, fullCart) => {
        if (!group || !group.mainItem) return;

        const actions = [];
        const mainItem = group.mainItem;
        const mainQuantity = mainItem.quantity;

        // Determine if option has changed
        // Support both legacy (selected-option string) and new (selected-options-list array)
        // Determine new options list
        let newOptionsList = [];
        if (Array.isArray(selectedOption)) {
            newOptionsList = selectedOption.map(o => o.name || o).filter(Boolean);
        } else if (selectedOption) {
            const val = selectedOption.name || selectedOption;
            if (val) newOptionsList = [val];
        }

        const currentOptionsList = mainItem.custom?.fields?.['selected-options-list'] || [];
        // Fallback for legacy
        if (currentOptionsList.length === 0 && mainItem.custom?.fields?.['selected-option']) {
            currentOptionsList.push(mainItem.custom.fields['selected-option']);
        }

        // Compare arrays
        const sortedCurrent = [...currentOptionsList].sort();
        const sortedNew = [...newOptionsList].sort();
        const optionChanged = sortedCurrent.length !== sortedNew.length ||
            sortedCurrent.some((val, index) => val !== sortedNew[index]);

        const currentOption = sortedCurrent.length > 0 ? sortedCurrent[0] : null;
        const newOption = sortedNew.length > 0 ? sortedNew[0] : null;

        // Determine if add-ons have changed
        const currentAddOnIds = (group.addOns || []).map(item => item.productId);
        const newAddOnIds = selectedAddOns.map(item => item.id);
        const addOnsChanged =
            currentAddOnIds.length !== newAddOnIds.length ||
            !currentAddOnIds.every(id => newAddOnIds.includes(id));

        // If option or add-ons changed, regenerate the association key
        let newAssocKey = group.key;
        const oldAssocKey = group.key;

        if (optionChanged || addOnsChanged) {
            // Regenerate association key with the NEW option and/or NEW add-ons
            // Extract product key - prioritize productKey field from lineItem
            const productKey = mainItem.productKey;

            if (!productKey) {
                console.warn('Warning: mainItem.productKey not found, association-key may not be regenerated correctly');
                return null;
            }

            // Use selectedAddOns (the newly selected add-ons) instead of group.addOns (currently attached)
            // Extract keys from Product objects - they should have a 'key' field
            const addonKeys = selectedAddOns
                .map(item => {
                    // Product objects from API have 'key' field, or we fallback to productKey
                    if (item.key) return item.key;
                    if (item.productKey) return item.productKey;
                    // If it's a full product object with masterData
                    if (item.masterData?.current?.key) return item.masterData.current.key;
                    return null;
                })
                .filter(k => k)
                .sort();

            // Delegate Rate
            const delegateRate = mainItem.custom?.fields?.['delegate-rate'];


            // Use new options list if changed, otherwise use current
            const optionsToUse = optionChanged ? newOptionsList : currentOptionsList;

            // Generate deterministic hash key
            newAssocKey = generateAssociationKey(
                productKey,
                addonKeys,
                optionsToUse || [],
                delegateRate || ''
            );

            // Check if newAssocKey matches any other main item in the cart
            // If so, we need to remove this item and increment the quantity of the matching one
            if (fullCart && newAssocKey !== oldAssocKey) {
                // Helper to identify pass products (main items)
                const isPassProduct = (item) => {
                    const hasPassOptions = item.variant?.attributes?.some(attr => attr.name === 'pass-options');
                    const hasPassBenefits = item.variant?.attributes?.some(attr => attr.name === 'pass-benefits');
                    const hasSelectedOption = item.custom?.fields?.['selected-option'];
                    const hasSelectedOptionsList = item.custom?.fields?.['selected-options-list']?.length > 0;
                    return hasPassOptions || hasPassBenefits || hasSelectedOption || hasSelectedOptionsList;
                };
                
                const otherMainItemWithNewKey = fullCart.lineItems?.find(li => {
                    const hasLegacyOption = li.custom?.fields?.['selected-option'];
                    const hasNewOptionsList = li.custom?.fields?.['selected-options-list']?.length > 0;
                    return li.custom?.fields?.['association-key'] === newAssocKey &&
                        (hasLegacyOption || hasNewOptionsList) &&
                        li.id !== mainItem.id;
                });

                if (otherMainItemWithNewKey) {
                    // Calculate total quantity: existing group + current group
                    // Must sum ALL main items in existing group (handles multi-buy splits)
                    const existingGroupMainItems = fullCart.lineItems.filter(li =>
                        li.custom?.fields?.['association-key'] === newAssocKey &&
                        isPassProduct(li)
                    );
                    const existingGroupTotal = existingGroupMainItems.reduce((sum, item) => sum + (item.quantity || 0), 0);
                    
                    // Calculate mainQuantity from CURRENT group (sum all splits)
                    // Find ALL main items in the cart with the OLD association key
                    const actualAssocKeyForCurrent = mainItem.custom?.fields?.['association-key'];
                    const currentGroupMainItems = fullCart.lineItems.filter(li =>
                        li.custom?.fields?.['association-key'] === actualAssocKeyForCurrent &&
                        isPassProduct(li)
                    );
                    const currentGroupTotal = currentGroupMainItems.reduce((sum, item) => sum + (item.quantity || 0), 0);
                    
                    const newTotalQuantity = existingGroupTotal + currentGroupTotal;

                    // Remove current group entirely (ALL items including multi-buy splits)
                    // Use ACTUAL association-key from mainItem, not display group.key
                    const actualAssocKey = mainItem.custom?.fields?.['association-key'];
                    const currentGroupAllItems = fullCart.lineItems.filter(li =>
                        li.custom?.fields?.['association-key'] === actualAssocKey
                    );
                    
                    const removeActions = currentGroupAllItems.map(item => ({
                        action: 'removeLineItem',
                        lineItemId: item.id
                    }));

                    await updateCart(removeActions);
                    
                    // Update existing group to new total quantity
                    // Backend handles multi-buy discount recalculation and add-on syncing
                    const updatedCart = await getCart();
                    const existingGroupAddOns = updatedCart.lineItems.filter(li =>
                        li.custom?.fields?.['association-key'] === newAssocKey &&
                        !isPassProduct(li)
                    );
                    
                    const targetGroupContext = {
                        mainItem: updatedCart.lineItems.find(li => li.id === otherMainItemWithNewKey.id),
                        addOns: existingGroupAddOns
                    };

                    return await cartService.updateQuantity(targetGroupContext, newTotalQuantity, updatedCart);
                }
            }

            // Update the main item with new custom fields
            actions.push({
                action: 'setLineItemCustomField',
                lineItemId: mainItem.id,
                name: 'association-key',
                value: newAssocKey
            });
            // Also update delegate-rate if present
            if (mainItem.custom?.fields?.['delegate-rate']) {
                actions.push({
                    action: 'setLineItemCustomField',
                    lineItemId: mainItem.id,
                    name: 'delegate-rate',
                    value: mainItem.custom.fields['delegate-rate']
                });
            }

            // Update selected-options-list only if option actually changed
            if (optionChanged) {
                actions.push({
                    action: 'setLineItemCustomField',
                    lineItemId: mainItem.id,
                    name: 'selected-options-list',
                    value: newOptionsList
                });
            }
        }

        // Use the appropriate association key for add-ons
        const assocKey = newAssocKey;

        // 1. Identify Add-ons to REMOVE and UPDATE EXISTING ones
        // Current add-on line items that are NOT in the selected list (by product ID)
        const currentAddOnLineItems = group.addOns || [];

        currentAddOnLineItems.forEach(lineItem => {
            const stillSelected = selectedAddOns.find(p => p.id === lineItem.productId);
            if (!stillSelected) {
                // Remove add-ons that are no longer selected
                actions.push({
                    action: 'removeLineItem',
                    lineItemId: lineItem.id
                });
            } else if (optionChanged || addOnsChanged) {
                // If option or add-ons changed, update the association-key of existing add-ons to match the new key
                actions.push({
                    action: 'setLineItemCustomField',
                    lineItemId: lineItem.id,
                    name: 'association-key',
                    value: assocKey
                });
            }
        });

        // 2. Identify Add-ons to ADD
        // Selected products that are NOT currently in the group
        for (const product of selectedAddOns) {
            const alreadyInGroup = currentAddOnLineItems.find(li => li.productId === product.id);

            if (!alreadyInGroup) {
                // We need to add this product as a new line item
                // But updateCart can only do specific actions.
                // Creating new line items via updateCart is 'addLineItem'.

                const variantId = product.masterData?.current?.masterVariant?.id || 1;

                // Determine Price (External)
                const priceObj = product.masterData?.current?.masterVariant?.prices?.[0];
                const centAmount = priceObj?.discounted?.value?.centAmount ||
                    priceObj?.value?.centAmount || 0;
                const currencyCode = priceObj?.value?.currencyCode || 'USD';

                const addAction = {
                    action: 'addLineItem',
                    productId: product.id,
                    variantId: variantId,
                    quantity: mainQuantity, // Match pass quantity
                    externalPrice: {
                        centAmount: centAmount,
                        currencyCode: currencyCode
                    },
                    custom: {
                        type: { key: 'lineitem-addons-type', typeId: 'type' },
                        fields: {
                            'association-key': assocKey,
                            ...(mainItem.custom?.fields?.['delegate-rate'] ? { 'delegate-rate': mainItem.custom.fields['delegate-rate'] } : {})
                        }
                    }
                };

                // Note: 'lineitem-addons-type' key needs to be resolvable.
                // If we need the Type ID, we might need to fetch it or store it in env.
                // 'home-page.js' uses process.env.REACT_APP_LINE_ITEM_TYPE_ID.
                // We should probably accept typeId as param or look it up.
                // For now, let's assume we can pass the same Type ID used for the Main Item if available.

                if (mainItem.custom?.type?.id) {
                    addAction.custom.type = { typeId: 'type', id: mainItem.custom.type.id };
                }

                actions.push(addAction);
            }
        }

        if (actions.length > 0) {
            const result = await updateCart(actions);
            return result;
        }
        return null;
    },

    /**
     * Sync cart prices with latest product prices from CommerceTools
     * @param {string} cartId - Cart ID to sync
     * @returns {Promise<{cart: Object, priceChanges: Array}>} Updated cart and price changes
     */
    syncCartPrices: async (cartId) => {
        try {
            const response = await api.post(CART_SYNC_PRICES, { cartId });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.error || 'Failed to sync cart prices');
            }

            return await response.json();
        } catch (error) {
            throw error;
        }
    }
};
