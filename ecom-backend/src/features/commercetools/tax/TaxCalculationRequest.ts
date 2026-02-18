export interface TaxCalculationRequest {
    meta: {
        requestId: string;
        consumerIdentifier: string;
        primaryLanguage: string;
    };
    data: {
        orderId: string;
        orderDate: string;
        account: {
            taxNumber: string | null;
        };
        customer: {
            address: Array<{
                line1: string;
                line2: string;
                city: string;
                province: string;
                state: string;
                country: string;
                postalCode: string;
                type: string;
            }>;
        };
        currency: string;
        shipFrom: {
            street: string;
            city: string;
            province: string;
            state: string;
            country: string;
            postalCode: string;
        };
        eventLocation: {
            street: string;
            city: string;
            province: string;
            state: string;
            country: string;
            postalCode: string;
        };
        tax: {
            isExempt: {
                all: boolean;
            };
        };
        customAttributes: Array<{
            name: string | null;
            value: string | null;
        }>;
        lineItems: Array<{
            lineReference: number;
            quantity: number;
            transactionType: string;
            pointOfTitleTransfer: string;
            priceData: {
                unitAmount: number;
                productData: {
                    name: string;
                    description: string;
                    categoryCode: string;
                };
            };
            customAttributes: Array<{
                name: string | null;
                value: string | null;
            }>;
        }>;
    };
}
