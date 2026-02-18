export interface Payment {
    id: string;
    version: number;
    amountPlanned: {
        type: string;
        currencyCode: string;
        centAmount: number;
        fractionDigits: number;
    };
    paymentMethodInfo: {
        paymentInterface?: string;
        method?: string;
    };
    interfaceId?: string;
    paymentStatus?: any;
    transactions?: any[];
    interfaceInteractions?: any[];
    createdAt?: string;
    lastModifiedAt?: string;
}
