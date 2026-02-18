export interface OrderListResponse {
  limit: number;
  offset: number;
  count: number;
  total: number;
  results: Order[];
}

export interface Order {
  type: string;
  id: string;
  version: number;
  versionModifiedAt: string;
  lastMessageSequenceNumber: number;
  createdAt: string;
  lastModifiedAt: string;
  lastModifiedBy: OrderActor;
  createdBy: OrderActor;
  customerEmail?: string;
  anonymousId?: string;
  totalPrice: PriceValue;
  taxedPrice?: TaxedPrice;
  country: string;
  taxRoundingMode: string;
  taxCalculationMode: string;
  origin: string;
  shippingMode: string;
  shippingAddress: Address;
  shipping: unknown[];
  discountTypeCombination?: { type: string };
  lineItems: LineItem[];
  customLineItems: unknown[];
  transactionFee: boolean;
  discountCodes: DiscountCode[];
  directDiscounts: unknown[];
  cart?: Reference;
  billingAddress?: Address;
  itemShippingAddresses: unknown[];
  refusedGifts: unknown[];
  store?: StoreReference;
  paymentInfo?: PaymentInfo;
  custom?: CustomFields;
}

export interface OrderActor {
  clientId?: string;
  isPlatformClient: boolean;
}

export interface Reference {
  typeId: string;
  id: string;
}

export interface StoreReference {
  typeId: string;
  key: string;
}

export interface PaymentInfo {
  payments: Reference[];
}

export interface CustomFields {
  type: Reference;
  fields: Record<string, unknown>;
}

export interface DiscountCode {
  discountCode: Reference;
  state: string;
}

export interface PriceValue {
  type: string;
  currencyCode: string;
  centAmount: number;
  fractionDigits: number;
}

export interface TaxedPrice {
  totalNet: PriceValue;
  totalGross: PriceValue;
  taxPortions: TaxPortion[];
  totalTax: PriceValue;
}

export interface TaxPortion {
  rate: number;
  amount: PriceValue;
  name: string;
}

export interface Address {
  firstName: string;
  lastName: string;
  streetName: string;
  streetNumber: string;
  postalCode: string;
  city: string;
  state?: string;
  country: string;
  phone?: string;
}

export interface LineItem {
  id: string;
  productId: string;
  productKey: string;
  productType: {
    typeId: string;
    id: string;
    version: number;
  };
  productSlug: { [locale: string]: string };
  name: { [locale: string]: string };
  variant: ProductVariant;
  price: PriceWithId;
  quantity: number;
  discountedPrice?: DiscountedPrice;
  discountedPricePerQuantity: DiscountedPricePerQuantity[];
  taxRate: TaxRate;
  perMethodTaxRate: unknown[];
  addedAt: string;
  lastModifiedAt: string;
  state: Array<{
    quantity: number;
    state: Reference;
  }>;
  priceMode: string;
  lineItemMode: string;
  priceRoundingMode: string;
  totalPrice: PriceValue;
  taxedPrice: TaxedPrice;
  taxedPricePortions: unknown[];
  custom?: CustomFields;
}

export interface ProductVariant {
  id: number;
  sku: string;
  prices: PriceWithId[];
  images: unknown[];
  attributes: Attribute[];
  assets: unknown[];
  availability: ProductAvailability;
}

export interface PriceWithId {
  id: string;
  value: PriceValue;
}

export interface Attribute {
  name: string;
  value: string | string[] | AttributeReference[];
}

export interface AttributeReference {
  typeId: string;
  id: string;
}

export interface ProductAvailability {
  isOnStock: boolean;
  availableQuantity: number;
  version: number;
  id: string;
}

export interface DiscountedPrice {
  value: PriceValue;
  includedDiscounts: IncludedDiscount[];
}

export interface IncludedDiscount {
  discount: Reference;
  discountedAmount: PriceValue;
}

export interface DiscountedPricePerQuantity {
  quantity: number;
  discountedPrice: DiscountedPrice;
}

export interface TaxRate {
  name: string;
  amount: number;
  includedInPrice: boolean;
  country: string;
  subRates: unknown[];
}

export interface Money {
  type: string;
  currencyCode: string;
  centAmount: number;
  fractionDigits: number;
}
