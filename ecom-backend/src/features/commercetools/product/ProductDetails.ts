
export interface ProductAttributeObject {
  name: string;
  value: string;
}

export interface ProductReference {
  typeId: string;
  id: string;
}

export type ProductAttributeValue =
  | string
  | string[]
  | ProductAttributeObject[]
  | ProductReference[]
  | ProductAttributeObject[][];

export interface ProductAttribute {
  name: string;
  value: ProductAttributeValue;
}

export interface ProductVariantDetails {
  id: number;
  sku?: string;
  key?: string;
  prices?: Array<{
    id: string;
    value: {
      type: string;
      currencyCode: string;
      centAmount: number;
      fractionDigits: number;
    };
    key?: string;
    country?: string;
  }>;
  images?: Array<{
    url: string;
    dimensions: { w: number; h: number };
  }>;
  attributes?: ProductAttribute[];
  assets?: any[];
  availability?: {
    isOnStock: boolean;
    availableQuantity: number;
    version: number;
    id: string;
  };
}

export interface ProductMasterData {
  name: Record<string, string>;
  description: Record<string, string>;
  categories: Array<{ typeId: string; id: string }>;
  categoryOrderHints: Record<string, string>;
  slug: Record<string, string>;
  masterVariant: ProductVariantDetails;
  variants: ProductVariantDetails[];
  searchKeywords: Record<string, unknown>;
  attributes: ProductAttribute[];
  assets?: any[];
  availability?: {
    isOnStock: boolean;
    availableQuantity: number;
    version: number;
    id: string;
  };
}

export interface ProductMasterDataContainer {
  current: ProductMasterData;
  staged: ProductMasterData;
  published: boolean;
  hasStagedChanges: boolean;
}

export interface ProductDetailsUser {
  typeId?: string;
  id?: string;
}

export interface ProductDetailsLastModifiedBy {
  isPlatformClient: boolean;
  user?: ProductDetailsUser;
}

export interface ProductDetailsCreatedBy {
  clientId?: string;
  isPlatformClient: boolean;
  user?: ProductDetailsUser;
}

export interface ProductDetails {
  id: string;
  version: number;
  versionModifiedAt: string;
  lastMessageSequenceNumber: number;
  createdAt: string;
  lastModifiedAt: string;
  lastModifiedBy: ProductDetailsLastModifiedBy;
  createdBy: ProductDetailsCreatedBy;
  productType: {
    typeId: string;
    id: string;
  };
  masterData: ProductMasterDataContainer;
  key: string;
  taxCategory?: {
    typeId: string;
    id: string;
  };
  lastVariantId: number;
}
