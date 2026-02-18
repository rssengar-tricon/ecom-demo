export interface Cart {
  type: string;
  id: string;
  version: number;
  versionModifiedAt: string;
  lastMessageSequenceNumber: number;
  createdAt: string;
  lastModifiedAt: string;
  lastModifiedBy: Record<string, unknown>;
  createdBy?: Record<string, unknown>;
  anonymousId?: string;
  customerEmail?: string;
  customerGroup?: {
    typeId: string;
    id: string;
  };
  lineItems: LineItem[];
  cartState: string;
  totalPrice: Price;
  country: string;
  shippingMode: string;
  shipping: any[];
  customLineItems: any[];
  discountCodes: any[];
  directDiscounts: any[];
  inventoryMode: string;
  priceRoundingMode: string;
  taxMode: string;
  taxRoundingMode: string;
  taxCalculationMode: string;
  taxedPrice?: {
    totalNet: Value;
    totalGross: Value;
    totalTax?: Value;
  };
  deleteDaysAfterLastModification: number;
  refusedGifts: any[];
  origin: string;
  itemShippingAddresses: any[];
  discountTypeCombination: DiscountTypeCombination;
  totalLineItemQuantity: number;
}

export interface LineItem {
  id: string;
  productId: string;
  productKey: string;
  productType: ProductType;
  productSlug: Record<string, string>;
  name: Record<string, string>;
  variant: Variant;
  price: Price;
  quantity: number;
  discountedPricePerQuantity: any[];
  perMethodTaxRate: any[];
  addedAt: string;
  lastModifiedAt: string;
  state: State[];
  priceMode: string;
  lineItemMode: string;
  priceRoundingMode: string;
  totalPrice: Price;
  taxedPricePortions: any[];
  custom?: Custom;
}

export interface ProductType {
  typeId: string;
  id: string;
  version?: number;
}

export interface Variant {
  id: number;
  sku: string;
  prices: Price[];
  images: any[];
  attributes: Attribute[];
  assets: any[];
  availability: Availability;
}

export interface PriceDiscounted {
  value: Value;
  discount: {
    typeId: string;
    id: string;
  };
}

export interface Price {
  id?: string;
  value: Value;
  key?: string;
  country?: string;
  customerGroup?: {
    typeId: string;
    id: string;
  };
  discounted?: PriceDiscounted;
  type?: string;
  currencyCode?: string;
  centAmount?: number;
  fractionDigits?: number;
}

export interface Value {
  type: string;
  currencyCode: string;
  centAmount: number;
  fractionDigits: number;
}

export interface Attribute {
  name: string;
  value: any;
}

export interface Availability {
  isOnStock: boolean;
  availableQuantity: number;
  version: number;
  id: string;
}

export interface State {
  quantity: number;
  state: {
    typeId: string;
    id: string;
  };
}

export interface Custom {
  type: {
    typeId: string;
    id: string;
  };
  fields: Record<string, any>;
}

export interface DiscountTypeCombination {
  type: string;
}
