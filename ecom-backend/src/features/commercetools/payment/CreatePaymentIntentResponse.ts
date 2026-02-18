export interface CreatePaymentIntentResponse {
    clientSecret: string;
    paymentIntentId: string;
    isSingleStore: boolean;
    storeBreakdown: Record<string, number>;
    amount: number;
    currency: string;
}
