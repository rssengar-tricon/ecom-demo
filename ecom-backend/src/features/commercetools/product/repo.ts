import type { Product } from "./model";
import type { ProductSelectionProductsResult } from "./model";
import type { ProductDetails } from "./model";
import type { ProductSelection } from "./model";
import type { ProductDetailsWithQuery } from "./model";

export interface ProductRepository {
  getProducts(req?: any, res?: any, query?: any): Promise<Product[]>;
  getProductById(productId: string, req?: any, res?: any, query?: any): Promise<Product | null>;
  getProductDetailsById(productId: string, req?: any, query?: any): Promise<ProductDetails | null>;
  getProductSelections(req?: any, query?: any): Promise<ProductSelection[]>;
  getProductsBySelectionId(selectionId: string, req?: any, query?: any): Promise<ProductSelectionProductsResult>;
  getProductDetailsWithQuery(req?: any, query?: any): Promise<ProductDetailsWithQuery>;
  getProductByKey(key: string, req?: any, query?: any): Promise<ProductDetails | null>;
}
