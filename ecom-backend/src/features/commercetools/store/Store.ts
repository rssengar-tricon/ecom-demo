
export interface StoreUserRef {
  typeId: string;
  id: string;
}

export interface StoreLastModifiedBy {
  isPlatformClient: boolean;
  user?: StoreUserRef;
}

export interface StoreCreatedBy {
  clientId?: string;
  isPlatformClient: boolean;
  user?: StoreUserRef;
}

export interface StoreCustom {
  type: {
    typeId: string;
    id: string;
  };
  fields: {
    stripeAccountId: string;
  };
}

export interface StoreProductSelection {
  productSelection: {
    typeId: string;
    id: string;
  };
  active: boolean;
}

export interface StoreCountry {
  code: string;
}

export interface Store {
  id: string;
  version: number;
  versionModifiedAt: string;
  lastMessageSequenceNumber: number;
  createdAt: string;
  lastModifiedAt: string;
  lastModifiedBy: StoreLastModifiedBy;
  createdBy: StoreCreatedBy;
  key: string;
  name: { [locale: string]: string };
  languages: string[];
  distributionChannels: unknown[];
  supplyChannels: unknown[];
  custom?: StoreCustom;
  productSelections: StoreProductSelection[];
  countries: (string | StoreCountry)[];
}

export interface StoreListResponse {
  limit: number;
  offset: number;
  count: number;
  total: number;
  results: Store[];
}
