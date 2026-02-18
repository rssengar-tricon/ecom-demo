export interface CartDiscountListResponse {
    limit: number;
    offset: number;
    count: number;
    total: number;
    results: CartDiscount[];
}

export interface CartDiscount {
  id: string;
  version: number;
  versionModifiedAt: string;
  lastMessageSequenceNumber: number;
  createdAt: string;
  lastModifiedAt: string;
  lastModifiedBy: CartDiscountActor;
  createdBy: CartDiscountActor;
  value: CartDiscountValue;
  cartPredicate: string;
  target: CartDiscountTarget;
  name: { [locale: string]: string };
  description: { [locale: string]: string };
  stackingMode: string;
  isActive: boolean;
  requiresDiscountCode: boolean;
  sortOrder: string;
  references: unknown[];
  stores: unknown[];
  key?: string;
}

export interface CartDiscountActor {
  isPlatformClient: boolean;
  clientId?: string;
  user?: {
    typeId?: string;
    id?: string;
    clientId?: string;
  };
}


export type CartDiscountValue = RelativeValue;

export interface RelativeValue {
    type: "relative";
    permyriad: number;
}


export type CartDiscountTarget = MultiBuyLineItemsTarget | ShippingTarget | LineItemsTarget | TotalPriceTarget;

export interface MultiBuyLineItemsTarget {
    type: "multiBuyLineItems";
    predicate: string;
    triggerQuantity: number;
    discountedQuantity: number;
    selectionMode: string;
}

export interface ShippingTarget {
    type: "shipping";
}

export interface LineItemsTarget {
    type: "lineItems";
    predicate: string;
}

export interface TotalPriceTarget {
    type: "totalPrice";
}
