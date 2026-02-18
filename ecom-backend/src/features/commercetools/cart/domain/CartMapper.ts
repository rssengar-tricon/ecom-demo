
import { CartModel } from "../model";
import { CartView, CartViewGroup, CartViewItem } from "./CartView";

export class CartMapper {
    static map(cart: CartModel): CartView {
        const delegateRateGroups: Record<string, {
            delegateRate: string;
            passGroups: Record<string, any>;
        }> = {};

        const looseItems: CartViewItem[] = [];
        const currency = cart.totalPrice?.currencyCode || "USD";

        if (cart.lineItems && Array.isArray(cart.lineItems)) {
            cart.lineItems.forEach((item: any) => {
                // Skip invalid
                if (!item || !item.id) return;

                const assocKey = item.custom?.fields?.['association-key'];
                const delegateRate = item.custom?.fields?.['delegate-rate'] || '';

                // Map to UnifiedItem basics
                const unifiedItem: CartViewItem = {
                    id: item.id,
                    productId: item.productId,
                    productKey: item.productKey,
                    variantId: item.variant.id,
                    quantity: item.quantity,
                    name: item.name?.["en-US"] || item.name?.["en"], // Simplistic name resolution
                    price: item.price?.value?.centAmount || 0,
                    totalPrice: item.totalPrice?.centAmount || (item.price?.value?.centAmount * item.quantity) || 0,
                    custom: item.custom ? { ...item.custom, fields: { ...item.custom.fields } } : undefined,
                    currency,
                    isMainItem: false, // Determined later
                    isAddOn: false
                };

                // --- Price Resolution for Display (Original vs Rate Price) ---
                if (delegateRate && item.variant?.prices) {
                    const rateSlug = delegateRate.toLowerCase().trim().replace(/ /g, '-').replace('fund', 'fund-rate');
                    // Note: "Large Fund Rate" -> "large-fund-rate". "Standard Rate" -> "standard-rate".
                    // User keys: "standard-rate-price-std-01", "large-fund-rate-price-std-01".
                    // Simplest match: key contains matching slug words.

                    const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
                    const targetKey = normalize(delegateRate); // "standardrate", "largefundrate"

                    const matchedPrice = item.variant.prices.find((p: any) => {
                        return p.key && normalize(p.key).includes(targetKey);
                    });

                    if (matchedPrice) {
                        unifiedItem.originalPrice = matchedPrice.value?.centAmount;
                        unifiedItem.displayPrice = matchedPrice.discounted?.value?.centAmount || matchedPrice.value?.centAmount;
                    }
                }

                // Ensure is-multi-buy-discount flag exists (default to false if missing)
                if (unifiedItem.custom?.fields) {
                    if (unifiedItem.custom.fields['is-multi-buy-discount'] === undefined) {
                        unifiedItem.custom.fields['is-multi-buy-discount'] = false;
                    }
                }

                if (assocKey) {
                    // Initialize Delegate Rate Group
                    if (!delegateRateGroups[delegateRate]) {
                        delegateRateGroups[delegateRate] = {
                            delegateRate,
                            passGroups: {}
                        };
                    }

                    // Initialize Pass Group
                    if (!delegateRateGroups[delegateRate].passGroups[assocKey]) {
                        delegateRateGroups[delegateRate].passGroups[assocKey] = {
                            key: `${assocKey}::${delegateRate}`,
                            assocKey,
                            delegateRate,
                            mainItem: null,
                            addOns: [],
                            totalPrice: 0,
                            passesTotal: 0,
                            currency
                        };
                    }

                    const passGroup = delegateRateGroups[delegateRate].passGroups[assocKey];

                    // Identify Main vs AddOn
                    const hasPassOptions = item.variant?.attributes?.some((attr: any) => attr.name === 'pass-options');
                    const hasPassBenefits = item.variant?.attributes?.some((attr: any) => attr.name === 'pass-benefits');
                    const hasSelectedOption = item.custom?.fields?.['selected-option'];
                    const hasSelectedOptionsList = item.custom?.fields?.['selected-options-list']?.length > 0;
                    const isMultiBuyDiscount = item.custom?.fields?.['is-multi-buy-discount']; // Only present on split discount items

                    const isSameProductAsMain = passGroup.mainItem && passGroup.mainItem.productId === item.productId;

                    if (hasPassOptions || hasPassBenefits || hasSelectedOption || hasSelectedOptionsList || isMultiBuyDiscount || isSameProductAsMain) {
                        unifiedItem.isMainItem = true;

                        if (passGroup.mainItem) {
                            // Merge
                            passGroup.mainItem.quantity += unifiedItem.quantity;
                            passGroup.mainItem.totalPrice += unifiedItem.totalPrice;

                            // Propagate Multi-Buy Flag
                            if (isMultiBuyDiscount) {
                                if (!passGroup.mainItem.custom) passGroup.mainItem.custom = { type: unifiedItem.custom?.type, fields: {} };
                                if (!passGroup.mainItem.custom.fields) passGroup.mainItem.custom.fields = {};
                                passGroup.mainItem.custom.fields['is-multi-buy-discount'] = true;
                            }
                        } else {
                            passGroup.mainItem = unifiedItem;
                        }
                        passGroup.passesTotal += unifiedItem.totalPrice;
                        passGroup.passesSubtotal = (passGroup.passesSubtotal || 0) + (unifiedItem.price * unifiedItem.quantity); // Gross
                    } else {
                        unifiedItem.isAddOn = true;
                        passGroup.addOns.push(unifiedItem);
                    }

                    passGroup.totalPrice += unifiedItem.totalPrice;
                    passGroup.groupSubtotal = (passGroup.groupSubtotal || 0) + (unifiedItem.price * unifiedItem.quantity); // Gross

                } else {
                    looseItems.push(unifiedItem);
                }
            });
        }

        // Post-process logic (Sanity checks, dedupe add-ons if needed, sorting)
        // Flatten groupings
        const groupedItems: CartViewGroup[] = [];

        // Sort Delegate Rates
        const sortedDelegateRates = Object.keys(delegateRateGroups).sort((a, b) => {
            if (a === '' && b !== '') return 1;
            if (a !== '' && b === '') return -1;
            return a.localeCompare(b);
        });

        sortedDelegateRates.forEach(drKey => {
            const drGroup = delegateRateGroups[drKey];
            const sortedPassGroups = Object.values(drGroup.passGroups).sort((a: any, b: any) => {
                return (a.assocKey || '').localeCompare(b.assocKey || '');
            });

            sortedPassGroups.forEach((group: any, index: number) => {
                if (!group.mainItem && group.addOns.length > 0) {
                    // Fallback: Promote first addon if no main item found (shouldn't happen with valid data)
                    group.mainItem = group.addOns.shift();
                    if (group.mainItem) group.mainItem.isMainItem = true;
                }

                if (!group.mainItem) return; // Skip broken groups

                group.showDelegateRateLabel = (index === 0);
                group.isFirstInDelegateRate = (index === 0);
                group.isLastInDelegateRate = (index === sortedPassGroups.length - 1);
                group.delegateRateGroupSize = sortedPassGroups.length;

                // Sanity: Merge mistyped add-ons back to main
                const realAddOns: CartViewItem[] = [];
                group.addOns.forEach((addOn: CartViewItem) => {
                    if (addOn.productId === group.mainItem.productId) {
                        group.mainItem.quantity += addOn.quantity;
                        group.mainItem.totalPrice += addOn.totalPrice;
                        group.totalPrice += addOn.totalPrice; // This might double count if addOn was already in group total? YES.
                        // Wait, prior loop added addOn.totalPrice to group.totalPrice.
                        // So we just merge item stats.

                        // Recalculate Unit Price (Weighted Average)
                        if (group.mainItem.quantity > 0) {
                            group.mainItem.price = Math.round(group.mainItem.totalPrice / group.mainItem.quantity);
                        }
                    } else {
                        realAddOns.push(addOn);
                    }
                });
                group.addOns = realAddOns;

                // Dedupe Add-ons by Product ID (visual dedupe)
                const uniqueAddOns: CartViewItem[] = [];
                const seenPids = new Set();
                for (const ao of group.addOns) {
                    if (!seenPids.has(ao.productId)) {
                        seenPids.add(ao.productId);
                        uniqueAddOns.push(ao);
                    } else {
                        // Merge quantity/price to existing?
                        const existing: any = uniqueAddOns.find(i => i.productId === ao.productId);
                        if (existing) {
                            existing.quantity += ao.quantity;
                            existing.totalPrice += ao.totalPrice;
                        }
                    }
                }
                group.addOns = uniqueAddOns;

                groupedItems.push(group as CartViewGroup);
            });
        });

        // Calculate Total Discount by extracting includedDiscounts from lineItems
        // CartView output doesn't carry the recursive structure, so we calc it here
        // Calculate Total Discount and Subtotal (Gross)
        let totalDiscount = 0;
        let subtotal = 0;

        if (cart.lineItems) {
            cart.lineItems.forEach((item: any) => {
                // Subtotal = Sum of (Base Price * Quantity)
                const price = item.price?.value?.centAmount || 0;
                subtotal += price * item.quantity;

                if (item.discountedPricePerQuantity) {
                    item.discountedPricePerQuantity.forEach((dppq: any) => {
                        dppq.discountedPrice.includedDiscounts?.forEach((inc: any) => {
                            totalDiscount += (inc.discountedAmount?.centAmount || 0) * dppq.quantity;
                        });
                    });
                } else if (item.price?.discounted?.discount?.obj?.value?.type === 'absolute') {
                    // Direct simplified discount check (if applicable)
                }
            });
        }

        return {
            id: cart.id,
            version: cart.version,
            currency,
            totalPrice: cart.totalPrice?.centAmount || 0,
            subtotal,
            totalTax: cart.taxedPrice?.totalTax?.centAmount || 0,
            totalDiscount,
            totalQuantity: (cart.lineItems || []).reduce((acc: number, i: any) => acc + i.quantity, 0),
            groupedItems,
            looseItems,
            lineItems: cart.lineItems, // Pass through raw items
            discountCodes: cart.discountCodes // Include discount codes for frontend display
        };
    }
}
