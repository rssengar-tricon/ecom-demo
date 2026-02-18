export interface Project {
    key: string;
    name: string;
    countries: string[];
    currencies: string[];
    languages: string[];
    createdAt: string;
    createdBy: ProjectActor;
    lastModifiedAt: string;
    lastModifiedBy: ProjectActor;
    trialUntil: string;
    messages: ProjectMessages;
    carts: ProjectCarts;
    shoppingLists: ProjectShoppingLists;
    version: number;
    externalOAuth: ProjectExternalOAuth;
    searchIndexing: ProjectSearchIndexing;
    discounts: ProjectDiscounts;
    inventory: ProjectInventory;
}

export interface ProjectActor {
    isPlatformClient: boolean;
    user?: {
        typeId: string;
        id: string;
    };
    clientId?: string;
}

export interface ProjectMessages {
    enabled: boolean;
    deleteDaysAfterCreation: number;
}

export interface ProjectCarts {
    deleteDaysAfterLastModification: number;
    allowAddingUnpublishedProducts: boolean;
    countryTaxRateFallbackEnabled: boolean;
    cartDiscountCache: {
        enabled: boolean;
    };
    totalPriceDiscountDoesNotReduceExternalTax: boolean;
    loadParsedDiscountsEnabled: boolean;
    taxRoundingMode: string;
    priceRoundingMode: string;
}

export interface ProjectShoppingLists {
    deleteDaysAfterLastModification: number;
}

export interface ProjectExternalOAuth {
    url: string;
    authorizationHeader: string;
}

export interface ProjectSearchIndexing {
    products: {
        status: string;
    };
    orders: {
        status: string;
        lastModifiedAt: string;
        lastModifiedBy: ProjectActor;
    };
    customers?: {
        status: string;
        lastModifiedAt: string;
        lastModifiedBy: ProjectActor;
    };
}

export interface ProjectDiscounts {
    productVsCartDiscountCombination: string;
    discountCombinationMode: string;
}

export interface ProjectInventory {
    releaseExpiredReservations: boolean;
}
