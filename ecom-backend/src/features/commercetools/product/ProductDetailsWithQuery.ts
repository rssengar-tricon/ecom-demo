/* =========================
   Root Response
========================= */

export interface ProductDetailsWithQuery {
  limit: number;
  offset: number;
  count: number;
  total: number;
  results: Product[];
}

/* =========================
   Product
========================= */

export interface Product {
  id: string;
  version: number;
  versionModifiedAt: string;
  lastMessageSequenceNumber: number;
  createdAt: string;
  lastModifiedAt: string;
  lastModifiedBy?: ClientInfo;
  createdBy?: ClientInfo;
  productType: Reference;
  masterData: MasterData;
  key?: string;
  taxCategory?: Reference;
  lastVariantId: number;
}

/* =========================
   Common Types
========================= */

export interface ClientInfo {
  isPlatformClient: boolean;
  clientId?: string;
}

export interface Reference {
  typeId: string;
  id: string;
}

/* =========================
   Master Data
========================= */

export interface MasterData {
  current: ProductData;
  staged: ProductData;
  published: boolean;
  hasStagedChanges: boolean;
}

export interface ProductData {
  name: LocalizedString;
  description?: LocalizedString;
  categories: Reference[];
  categoryOrderHints: Record<string, string>;
  slug: LocalizedString;
  masterVariant: ProductVariant;
  variants: ProductVariant[];
  searchKeywords: Record<string, unknown>;
  attributes: Attribute[];
}

/* =========================
   Variant
========================= */

export interface ProductVariant {
  id: number;
  sku: string;
  prices: Price[];
  images: Image[];
  attributes: Attribute[];
  assets: Asset[];
  availability?: Availability;
}

/* =========================
   Pricing
========================= */

export interface Price {
  id: string;
  key?: string;
  value: Money;
  country?: string;
  customerGroup?: Reference;
}

export interface Money {
  type: "centPrecision";
  currencyCode: string;
  centAmount: number;
  fractionDigits: number;
}

/* =========================
   Attributes
========================= */

export interface Attribute {
  name: string;
  value: AttributeValue;
}

export type AttributeValue =
  | string
  | number
  | boolean
  | string[]
  | Reference[]
  | PassOption[][]
  | unknown;

/* For pass-options attribute */
export interface PassOption {
  name: string;
  value: string;
}

/* =========================
   Availability
========================= */

export interface Availability {
  isOnStock: boolean;
  availableQuantity: number;
  version: number;
  id: string;
}

/* =========================
   Media
========================= */

export interface Image {
  url?: string;
  dimensions?: {
    w: number;
    h: number;
  };
}

export interface Asset {
  id?: string;
  sources?: AssetSource[];
}

export interface AssetSource {
  uri: string;
  contentType?: string;
}

/* =========================
   Localization
========================= */

export interface LocalizedString {
  [locale: string]: string;
}
