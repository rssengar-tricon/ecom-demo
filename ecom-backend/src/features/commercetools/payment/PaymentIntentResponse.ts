export interface PaymentIntentTransfer {
  id: string;
  amount: number;
  currency: string;
  destination: string;
  storeKey?: string;
  metadata?: Record<string, any>;
}

export interface PaymentIntentResponse {
  id: string;
  status: string;
  amount: number;
  currency: string;
  metadata: Record<string, any>;
  charges: any[];
  transfers: PaymentIntentTransfer[];
}
