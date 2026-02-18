
import { CartModel, LineItem, CartAction } from "../model";

export interface ProcessingItem {
    id?: string;
    productId: string;
    variant: any; // Variant type
    quantity: number;
    addedAt?: string; // ISO string
    custom?: {
        fields?: Record<string, any>;
        type?: {
            typeId?: string;
            id: string;
        };
    };
    price?: any;
    ignoreQuantity?: boolean;
}

export class MultiBuyDiscountEngine {
    /**
     * Recalculates multi-buy discount actions globally across all cart item groups.
     * 
     * Key behaviors:
     * - FIFO allocation: Earliest added items receive full price first, then discount
     * - Global threshold: Threshold applies across ALL groups for the same product
     * - Real vs Virtual: Separates existing cart items from items to be added
     * - Consolidation: Prevents conflicting actions on same line item when spanning tiers
     * 
     * @param threshold - Number of items before discount applies (e.g., 3)
     * @param discountCents - Discount amount in cents per item after threshold (e.g., 500 = $5 off)
     * @param basePrice - Fallback base price in cents if not found on item
     * @param currency - Currency code (e.g., "USD")
     * @param cart - Current cart model
     * @param customType - Custom type definition for line items
     * @param itemsToProcess - Array of real (existing) and virtual (to-be-added) items
     * @returns Array of cart actions to update/add line items with correct pricing
     */
    static recalculateActions(
        threshold: number,
        discountCents: number,
        basePrice: number, // Fallback base price
        currency: string,
        cart: CartModel,
        customType: { typeId: string; id: string },
        itemsToProcess: ProcessingItem[]
    ): CartAction[] {
        const actions: CartAction[] = [];
        const consumedIds = new Set<string>();

        // 1. Prepare Chunks
        const chunks = itemsToProcess
            .map((item) => ({
                key: item.custom?.fields?.["association-key"],
                productId: item.productId,
                quantity: item.ignoreQuantity ? 0 : item.quantity,
                addedAt: item.addedAt || new Date().toISOString(),
                itemRef: item,
                isReal: !item.id?.startsWith("virtual-"),
                fullAlloc: 0,
                discAlloc: 0,
                // Capture price here for the chunk
                priceCentAmount: item.custom?.fields?.["original-base-price"]?.centAmount ?? item.price?.centAmount ?? basePrice // Priority: Custom > Item > Global
            }))
            .filter((c) => c.key && c.quantity > 0);

        // 2. Sort Chunks by Time (FIFO) - GLOBAL sorting across all groups
        const sortedChunks = chunks.sort((a, b) => {
            return new Date(a.addedAt).getTime() - new Date(b.addedAt).getTime();
        });

        // 3. Calculate GLOBAL quantity across all groups for the same product
        const totalQuantity = sortedChunks.reduce((sum, chunk) => sum + chunk.quantity, 0);

        // 4. Distribute Quotas across Chunks GLOBALLY (FIFO allocation)
        // This ensures that if threshold=3 and user has 2 Standard Rate + 2 VIP Rate passes,
        // the first 3 passes (by time) get full price, remaining get discount
        let remainingFullPriceQuota = threshold;

        sortedChunks.forEach((chunk) => {
            const qty = chunk.quantity;
            const fullQty = Math.min(qty, remainingFullPriceQuota);
            const discQty = qty - fullQty;

            chunk.fullAlloc = fullQty;
            chunk.discAlloc = discQty;

            remainingFullPriceQuota = Math.max(0, remainingFullPriceQuota - fullQty);
        });

        // 4. Merge Pass (Within same Key AND Price Tier AND Product)
        const mergedGroups: Record<string, { full: any | null; disc: any | null }> = {};

        sortedChunks.forEach((chunk) => {
            // Include productId AND isReal in the key to prevent merging real and virtual items
            // This ensures virtual items (to be added) don't merge with real items (to be updated)
            const key = `${chunk.productId}__${chunk.key}__${chunk.isReal}`;
            if (!mergedGroups[key]) {
                mergedGroups[key] = { full: null, disc: null };
            }

            if (chunk.fullAlloc > 0) {
                if (!mergedGroups[key].full) {
                    mergedGroups[key].full = { ...chunk, quantity: chunk.fullAlloc, isDiscount: false };
                } else {
                    mergedGroups[key].full.quantity += chunk.fullAlloc;
                }
            }

            if (chunk.discAlloc > 0) {
                if (!mergedGroups[key].disc) {
                    mergedGroups[key].disc = { ...chunk, quantity: chunk.discAlloc, isDiscount: true };
                } else {
                    mergedGroups[key].disc.quantity += chunk.discAlloc;
                }
            }
        });

        // Flatten merged groups into array
        const finalChunks: any[] = [];
        Object.values(mergedGroups).forEach((group) => {
            if (group.full) finalChunks.push(group.full);
            if (group.disc) finalChunks.push(group.disc);
        });

        // 4.5. Consolidate chunks for the same real line item
        // After merging, we may have multiple chunks referencing the same real line item ID
        // (e.g., one chunk for full price tier, another for discount tier when an item
        // spans both tiers due to multi-buy threshold). We consolidate these to generate
        // a single update action per line item, avoiding conflicting quantity changes.
        const consolidatedChunks: any[] = [];
        const realItemGroups = new Map<string, any[]>();

        finalChunks.forEach((chunk) => {
            if (chunk.isReal && chunk.itemRef?.id) {
                const itemId = chunk.itemRef.id;
                if (!realItemGroups.has(itemId)) {
                    realItemGroups.set(itemId, []);
                }
                realItemGroups.get(itemId)!.push(chunk);
            } else {
                // Virtual items (to be added) pass through unchanged
                consolidatedChunks.push(chunk);
            }
        });

        // Combine all chunks for each real line item into a single chunk
        realItemGroups.forEach((chunks, itemId) => {
            const totalQty = chunks.reduce((sum, c) => sum + c.quantity, 0);
            // Use properties from the first chunk, but with combined quantity
            // Price will be set correctly via externalPrice in action generation
            const primaryChunk = chunks[0];
            consolidatedChunks.push({
                ...primaryChunk,
                quantity: totalQty
            });
        });

        // 5. Generate Actions from consolidated chunks
        consolidatedChunks.forEach((chunk) => {
            const { itemRef, isReal, quantity, isDiscount, priceCentAmount } = chunk;

            // Calculate Target Price based on CHUNK's price
            const discountedPrice = Math.max(0, priceCentAmount - discountCents);
            const targetPrice = {
                centAmount: isDiscount ? discountedPrice : priceCentAmount,
                currencyCode: currency,
            };

            if (isReal) {
                consumedIds.add(itemRef.id!);
                const actualCartItem = cart.lineItems.find((li) => li.id === itemRef.id);
                if (!actualCartItem) return;

                const currentFlagRaw = actualCartItem.custom?.fields?.["is-multi-buy-discount"];
                const currentIsDiscount = currentFlagRaw === true;
                const currentQuantity = actualCartItem.quantity;

                // Check Price Deviation
                const currentPriceVal = actualCartItem.price?.value?.centAmount;
                const priceMismatch = currentPriceVal !== targetPrice.centAmount;

                if (currentQuantity !== quantity) {
                    actions.push({
                        action: "changeLineItemQuantity",
                        lineItemId: itemRef.id!,
                        quantity: quantity,
                        externalPrice: targetPrice,
                    });
                } else if (priceMismatch) {
                    actions.push({
                        action: "setLineItemPrice",
                        lineItemId: itemRef.id!,
                        externalPrice: targetPrice,
                    });
                } else if (
                    (currentIsDiscount && !isDiscount) ||
                    (!currentIsDiscount && isDiscount)
                ) {
                    actions.push({
                        action: "changeLineItemQuantity",
                        lineItemId: itemRef.id!,
                        quantity: quantity,
                        externalPrice: targetPrice,
                    });
                }

                if (currentFlagRaw !== isDiscount) {
                    actions.push({
                        action: "setLineItemCustomField",
                        lineItemId: itemRef.id!,
                        name: "is-multi-buy-discount",
                        value: isDiscount,
                    });
                }

                if (actualCartItem.custom?.fields?.["original-base-price"] === undefined) {
                    actions.push({
                        action: "setLineItemCustomField",
                        lineItemId: itemRef.id!,
                        name: "original-base-price",
                        value: {
                            "currencyCode": currency,
                            "centAmount": priceCentAmount
                        }
                    });
                }

            } else {
                // New Item
                actions.push({
                    action: "addLineItem",
                    productId: itemRef.productId,
                    variantId: itemRef.variant.id,
                    quantity: quantity,
                    externalPrice: targetPrice,
                    custom: {
                        type: { id: customType.id },
                        fields: {
                            ...(itemRef.custom?.fields || {}),
                            "is-multi-buy-discount": isDiscount,
                            "original-base-price": {
                                "currencyCode": currency,
                                "centAmount": priceCentAmount
                            }
                        },
                    },
                });
            }
        });

        // 6. Cleanup
        // We must remove ANY item that was in itemsToProcess (isReal) but NOT in finalChunks
        // Wait, finalChunks contains the MERGED result.
        // If an original item (chunk) was fully merged into another (impossible as we merge logic is basically same-key aggregation?), 
        // Or if its quantity became 0? (excluded from chunks).

        // Better logic:
        // We processed `itemsToProcess`. If an item in `itemsToProcess` (that is real) 
        // was NOT used in an action (e.g. `changeLineItemQuantity` or preserved), it implies it should be removed?
        // Actually, the engine creates NEW actions for everything.
        // Existing items that are NOT in the `actions` (as updates) should be removed?
        // NO. `actions` contains `changeLineItemQuantity` or `addLineItem`.

        // Correct Cleanup Logic:
        // Identify all "Real" items passed into `itemsToProcess`.
        // If any of them was NOT touched by a `changeLineItemQuantity` or `setLineItemPrice` action, 
        // AND it's not in the final output (e.g. quantity 0), it should be removed.

        // Actually, simpler:
        // `itemsToProcess` contains all the items we WANT to have (except virtuals which are new).
        // If an item ID is in `itemsToProcess` (and exists in cart) but does NOT appear in `consumedIds`, it means it effectively has 0 allocated quantity or was dropped.
        // So we remove line item.

        itemsToProcess.forEach(item => {
            if (item.id && !item.id.startsWith("virtual-") && !consumedIds.has(item.id)) {
                actions.push({ action: "removeLineItem", lineItemId: item.id });
            }
        });

        return actions;
    }
}
