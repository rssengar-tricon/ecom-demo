export interface CustomerGroupListResponse {
    limit: number;
    offset: number;
    count: number;
    total: number;
    results: CustomerGroup[];
}

export interface CustomerGroup {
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
        user?: {
            typeId: string;
            id: string;
        };
    };
    name: string;
}
