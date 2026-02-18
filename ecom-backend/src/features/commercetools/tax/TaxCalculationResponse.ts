export interface TaxCalculationResponse {
    meta: {
        requestId: string;
        consumerIdentifier: string;
        primaryLanguage: string;
        status: string;
        message: string;
        code: number;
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
            pointOfTitleTransfer: string;
            priceData: {
                unitAmount: number;
                productData: {
                    name: string;
                    description: string;
                    categoryCode: string;
                };
                unitTaxAmount: number;
                taxableBasis: number;
                exemptAmount: number;
                taxRate: number;
                effectiveTaxRate: number;
                taxSummary: Array<{
                    addressType: string;
                    adminZoneLevel: string;
                    authorityName: string;
                    authorityType: string;
                    erpTaxCode: string;
                    jurisdictionText: string;
                    natureOfTax: string;
                    authorityTaxAmount: number;
                    taxRate: number;
                    taxRateCode: string;
                    taxType: string;
                    taxableBasis: number;
                    exemptAmount: number;
                    isExempt: boolean;
                    euTransaction: string;
                    zoneName: string;
                    zoneLevel: string;
                    taxableCity: string;
                    taxableState: string;
                    taxableCountry: string;
                    taxableCountryName: string;
                    taxablePostalCode: string;
                }>;
            };
            customAttributes: Array<{
                name: string | null;
                value: string | null;
            }>;
        }>;
    };
}
