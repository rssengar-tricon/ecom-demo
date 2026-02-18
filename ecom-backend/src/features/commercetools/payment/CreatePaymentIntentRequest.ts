export interface CreatePaymentIntentRequest {
  cartId: string;
  productStoreMap?: Record<string, string>;
  taxSummary?: {
    taxAmount?: number;
    taxRate?: number;
    grandTotal?: number;
  };
  taxAmount?: number;
  taxRate?: number;
  grandTotal?: number;
  subtotal?: number;
  discountAmount?: number;
}
