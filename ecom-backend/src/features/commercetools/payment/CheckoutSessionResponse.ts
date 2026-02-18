
export interface Transfer {
  id: string;
  amount: number;
  currency: string;
  destination: string;
  storeKey?: string;
  created: number;
}

export interface CheckoutSessionResponse {
  id: string;
  status: string;
  paymentStatus: string;
  amountTotal: number;
  currency: string;
  customerEmail?: string;
  metadata: Record<string, any>;
  transfers: Transfer[];
}
