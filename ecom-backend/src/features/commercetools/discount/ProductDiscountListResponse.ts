export interface ProductDiscountListResponse {
    limit: number;
    offset: number;
    count: number;
    total: number;
    results: ProductDiscount[];
}

export interface ProductDiscount {
    id: string;
    version: number;
    versionModifiedAt: string;
    createdAt: string;
    lastModifiedAt: string;
    lastModifiedBy: {
        isPlatformClient: boolean;
        user?: {
            typeId: string;
            id: string;
        };
    };
    createdBy: {
        isPlatformClient: boolean;
        clientId?: string;
        user?: {
            typeId: string;
            id: string;
        };
    };
    value: ProductDiscountValue;
    predicate: string;
    name: {
        [locale: string]: string;
    };
    description: {
        [locale: string]: string;
    };
    isActive: boolean;
    sortOrder: string;
    references: any[];
    key: string;
    validFrom?: string;
    validUntil?: string;
}

export type ProductDiscountValue = AbsoluteValue | RelativeValue;

export interface AbsoluteValue {
    type: "absolute";
    money: Array<{
        type: string;
        currencyCode: string;
        centAmount: number;
        fractionDigits: number;
    }>;
}

export interface RelativeValue {
    type: "relative";
    permyriad: number;
}
