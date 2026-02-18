
export interface ProductAttribute {
  name: string;
  value: string | string[] | ProductAttributeObject | ProductAttributeObject[] | ProductReference | ProductReference[] | any;
}

export interface ProductAttributeObject {
  name: string;
  value: string;
}

export interface ProductReference {
  typeId: string;
  id: string;
}

export interface ProductPriceDiscount {
  value: {
    type: string;
    currencyCode: string;
    centAmount: number;
    fractionDigits: number;
  };
  discount: {
    typeId: string;
    id: string;
  };
}

export interface ProductPrice {
  id: string;
  value: {
    type: string;
    currencyCode: string;
    centAmount: number;
    fractionDigits: number;
  };
  key?: string;
  country?: string;
  customerGroup?: {
    typeId: string;
    id: string;
  };
  discounted?: ProductPriceDiscount;
}

export interface ProductImage {
  url: string;
  dimensions?: { w: number; h: number };
}

export interface ProductAvailability {
  isOnStock: boolean;
  availableQuantity: number;
  version: number;
  id: string;
}

export interface ProductVariant {
  id: number;
  sku?: string;
  key?: string;
  prices?: ProductPrice[];
  images?: ProductImage[];
  attributes?: ProductAttribute[];
  availability?: ProductAvailability;
  assets?: any[];
}

export interface Product {
  id: string;
  version: number;
  productType?: {
    typeId: string;
    id: string;
  };
  name: Record<string, string>;
  description?: Record<string, string>;
  slug?: Record<string, string>;
  categories?: Array<{ typeId: string; id: string }>;
  categoryOrderHints?: Record<string, string>;
  masterVariant: ProductVariant;
  variants?: ProductVariant[];
  searchKeywords?: Record<string, any>;
  attributes?: ProductAttribute[];
  hasStagedChanges?: boolean;
  published?: boolean;
  key?: string;
  createdAt?: string;
  lastModifiedAt?: string;
  taxCategory?: {
    typeId: string;
    id: string;
  };
}
