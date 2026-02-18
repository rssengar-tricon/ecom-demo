
export interface CartViewItem {
    id: string;
    productId: string;
    productKey?: string;
    variantId: number;
    quantity: number;
    name: string;
    price: number;
    totalPrice: number;
    custom?: {
        type: {
            typeId: string;
            id: string;
        };
        fields: Record<string, any>;
    };
    // Calculated/Display fields
    isMainItem: boolean;
    isAddOn: boolean;
    currency: string;
    originalPrice?: number; // Base Price (e.g. 2699)
    displayPrice?: number; // Early Bird/Standard Price (e.g. 2499)
}

export interface CartViewGroup {
    key: string;
    assocKey: string;
    delegateRate: string;
    mainItem: CartViewItem | null;
    addOns: CartViewItem[];
    totalPrice: number;
    passesTotal: number;
    passesSubtotal?: number; // Added: Gross total for passes (before discount)
    groupSubtotal?: number;  // Added: Gross total for entire group (before discount)
    currency: string;

    // UI Aids
    showDelegateRateLabel?: boolean;
    isFirstInDelegateRate?: boolean;
    isLastInDelegateRate?: boolean;
    delegateRateGroupSize?: number;
}

export interface CartView {
    id: string;
    version: number;
    currency: string;
    totalPrice: number;
    subtotal: number;
    totalTax: number;
    totalDiscount: number;
    totalQuantity: number;
    groupedItems: CartViewGroup[]; // The structured view
    looseItems: CartViewItem[];    // Items that don't fit the structure
    lineItems?: any[];             // Raw line items (optional, for backward compatibility/tax calc)
    discountCodes?: any[];         // Added for frontend display of applied discounts
}
