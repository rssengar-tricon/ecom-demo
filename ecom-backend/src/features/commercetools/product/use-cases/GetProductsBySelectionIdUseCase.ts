import type { ProductRepository } from "../repo";
import type { ProductSelectionProductsResult } from "../model";

export class GetProductsBySelectionIdUseCase {
  constructor(private productRepository: ProductRepository) {}

  async execute(selectionId: string, req?: any, query?: any): Promise<ProductSelectionProductsResult> {
    return this.productRepository.getProductsBySelectionId(selectionId, req, query);
  }
}
