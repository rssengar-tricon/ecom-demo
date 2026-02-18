export interface ChannelListResponse {
    limit: number;
    offset: number;
    count: number;
    total: number;
    results: Channel[];
}

export interface Channel {
    id: string;
    version: number;
    versionModifiedAt: string;
    createdAt: string;
    lastModifiedAt: string;
    lastModifiedBy: {
        isPlatformClient: boolean;
    };
    createdBy: {
        isPlatformClient: boolean;
    };
    key: string;
    roles: string[];
    name: {
        [locale: string]: string;
    };
    description: {
        [locale: string]: string;
    };
}
