import { Reference, Money, TaxedPrice, Address, LineItem, CustomFields, StoreReference, PaymentInfo } from "./OrderListResponse";

export interface Order {
  type: string;
  id: string;
  version: number;
  versionModifiedAt?: string;
  lastMessageSequenceNumber: number;
  createdAt: string;
  lastModifiedAt: string;
  lastModifiedBy: {
    clientId: string;
    isPlatformClient: boolean;
  };
  createdBy: {
    clientId: string;
    isPlatformClient: boolean;
  };
  customerEmail?: string;
  anonymousId?: string;
  customerGroup?: Reference;
  totalPrice: Money;
  taxedPrice?: TaxedPrice;
  country: string;
  orderState: string;
  syncInfo: unknown[];
  returnInfo: unknown[];
  priceRoundingMode: string;
  taxMode: string;
  inventoryMode: string;
  taxRoundingMode: string;
  taxCalculationMode: string;
  origin: string;
  shippingMode: string;
  shippingAddress: Address;
  billingAddress?: Address;
  shipping: unknown[];
  discountTypeCombination?: { type: string };
  lineItems: LineItem[];
  customLineItems: unknown[];
  transactionFee: boolean;
  discountCodes: unknown[];
  directDiscounts: unknown[];
  cart?: Reference;
  itemShippingAddresses: unknown[];
  refusedGifts: unknown[];
  custom?: CustomFields;
  store?: StoreReference;
  paymentInfo?: PaymentInfo;
}
