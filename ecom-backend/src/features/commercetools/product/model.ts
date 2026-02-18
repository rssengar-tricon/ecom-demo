/** Product domain models (for repo and service). Re-exports from current entities. */
export type {
  Product,
  ProductVariant,
  ProductPrice,
  ProductImage,
  ProductAttribute,
  ProductAvailability,
  ProductPriceDiscount,
  ProductReference,
  ProductAttributeObject,
} from "./Product";
export type { ProductDetails, ProductMasterData, ProductVariantDetails } from "./ProductDetails";
export type {
  ProductDetailsWithQuery,
  ProductData,
  MasterData,
  ProductVariant as ProductDetailsVariant,
  Money,
  Price,
  Attribute,
  Image,
  Availability,
  Asset,
  LocalizedString,
} from "./ProductDetailsWithQuery";
export type { ProductSelection } from "./ProductSelection";
export type {
  ProductSelectionProductsResult,
  ProductSelectionProductsResultItem,
  ProductSelectionProductRef,
} from "./ProductSelectionByResult";
