
export interface StoreByKeyUserRef {
  typeId: string;
  id: string;
}

export interface StoreByKeyLastModifiedBy {
  isPlatformClient: boolean;
  user?: StoreByKeyUserRef;
}

export interface StoreByKeyCreatedBy {
  clientId?: string;
  isPlatformClient: boolean;
  user?: StoreByKeyUserRef;
}

export interface StoreByKeyCustom {
  type: {
    typeId: string;
    id: string;
  };
  fields: {
    stripeAccountId: string;
  };
}

export interface StoreByKeyProductSelection {
  productSelection: {
    typeId: string;
    id: string;
  };
  active: boolean;
}

export interface StoreByKeyCountry {
  code: string;
}

export interface StoreByKeyResponse {
  id: string;
  version: number;
  versionModifiedAt: string;
  lastMessageSequenceNumber: number;
  createdAt: string;
  lastModifiedAt: string;
  lastModifiedBy: StoreByKeyLastModifiedBy;
  createdBy: StoreByKeyCreatedBy;
  key: string;
  name: { [locale: string]: string };
  languages: string[];
  distributionChannels: unknown[];
  supplyChannels: unknown[];
  custom?: StoreByKeyCustom;
  productSelections: StoreByKeyProductSelection[];
  countries: (string | StoreByKeyCountry)[];
}
