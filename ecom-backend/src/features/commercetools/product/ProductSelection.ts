
export interface ProductSelectionUser {
  typeId: string;
  id: string;
}

export interface ProductSelectionCreatedBy {
  clientId?: string;
  isPlatformClient: boolean;
  user?: ProductSelectionUser;
}

export interface ProductSelectionLastModifiedBy {
  isPlatformClient: boolean;
  user?: ProductSelectionUser;
}

export interface ProductSelection {
  id: string;
  version: number;
  versionModifiedAt?: string;
  lastMessageSequenceNumber?: number;
  createdAt: string;
  lastModifiedAt: string;
  lastModifiedBy: ProductSelectionLastModifiedBy;
  createdBy: ProductSelectionCreatedBy;
  key: string;
  name: Record<string, string>;
  productCount: number;
  mode: string;
}
