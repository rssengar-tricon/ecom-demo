export interface CreateCheckoutSessionRequest {
  cartId: string;
  productStoreMap?: Record<string, string>;
  taxSummary?: {
    taxAmount?: number;
    taxRate?: number;
    grandTotal?: number;
  };
}
