export interface CartItem {
  id?: string;
  productId: string;
  productName?: string;
  productKey?: string;
  variantId: number;
  quantity: number;
  version?: number;
  eventStartDate?: string;
  eventEndDate?: string;
  "association-key"?: string;
  "selected-option"?: string;
  externalPrice?: {
    currencyCode: string;
    centAmount: number;
  };
  custom?: {
    type: {
      key?: string;
      id?: string;
    };
    fields: {
      [key: string]: any;
    };
  };
  totalPrice?: number;
  discountedPricePerQuantity?: any[];
  totalTax?: number;
}

export interface Cart {
  id: string;
  version: number;
  items: CartItem[];
  totalPrice: number;
  totalTax?: number;
  billingAddress?: Address;
  shippingAddress?: Address;
  currencyCode?: string;
}

export interface Address {
  firstName?: string;
  lastName?: string;
  streetName?: string;
  streetNumber?: string;
  postalCode?: string;
  city?: string;
  country?: string;
}

// Commerce Tools Cart Action Types
export type CartAction =
  | AddLineItemAction
  | RemoveLineItemAction
  | ChangeLineItemQuantityAction
  | SetLineItemCustomFieldAction
  | SetLineItemPriceAction
  | SetCustomerEmailAction
  | SetCountryAction;

export interface AddLineItemAction {
  action: "addLineItem";
  productId: string;
  variantId: number;
  quantity: number;
  externalPrice?: {
    currencyCode: string;
    centAmount: number;
  };
  custom?: {
    type: {
      key?: string;
      id?: string;
    };
    fields: {
      [key: string]: any;
    };
  };
}

export interface RemoveLineItemAction {
  action: "removeLineItem";
  lineItemId: string;
  quantity?: number;
  custom?: {
    type: {
      key?: string;
      id?: string;
    };
    fields: {
      [key: string]: any;
    };
  };
}

export interface ChangeLineItemQuantityAction {
  action: "changeLineItemQuantity";
  lineItemId: string;
  quantity: number;
  externalPrice?: {
    currencyCode: string;
    centAmount: number;
  };
  custom?: {
    type: {
      key?: string;
      id?: string;
    };
    fields: {
      [key: string]: any;
    };
  };
}

export interface SetLineItemCustomFieldAction {
  action: "setLineItemCustomField" | "setLineItemCustomType";
  lineItemId: string;
  // For setLineItemCustomField
  name?: string;
  value?: any;
  // For setLineItemCustomType
  type?: {
    key: string;
  };
  fields?: {
    [key: string]: any;
  };
  custom?: {
    type: {
      key?: string;
      id?: string;
    };
    fields: {
      [key: string]: any;
    };
  };
}

export interface SetCustomerEmailAction {
  action: "setCustomerEmail";
  email: string;
}


export interface SetCountryAction {
  action: "setCountry";
  country: string;
}

export interface SetLineItemPriceAction {
  action: "setLineItemPrice";
  lineItemId: string;
  externalPrice?: {
    currencyCode: string;
    centAmount: number;
  };
}
