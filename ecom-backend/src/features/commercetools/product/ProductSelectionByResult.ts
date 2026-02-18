
export interface ProductSelectionProductRef {
  typeId: string;
  id: string;
}

export interface ProductSelectionProductsResultItem {
  product: ProductSelectionProductRef;
}

export interface ProductSelectionProductsResult {
  limit: number;
  offset: number;
  count: number;
  total?: number;
  results: ProductSelectionProductsResultItem[];
}
