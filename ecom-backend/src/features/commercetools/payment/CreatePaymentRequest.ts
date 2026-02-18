export interface CreatePaymentRequest {
    amountPlanned: {
        currencyCode: string;
        centAmount: number;
    };
    paymentMethodInfo?: {
        paymentInterface?: string;
        method?: string;
    };
    interfaceId?: string;
    paymentStatus?: {
        interfaceCode?: string;
        interfaceText?: string;
    }
}
