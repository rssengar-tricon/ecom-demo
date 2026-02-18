export interface CreateCheckoutSessionResponse {
  sessionId: string;
  sessionUrl: string | null;
  storeBreakdown: Record<string, number>;
  isSingleStore: boolean;
  totalAmount: number;
  currency: string;
}
