import type { ProductRepository } from "../repo";
import type { ProductDetails } from "../model";

export class GetProductDetailsByIdUseCase {
  constructor(private productRepository: ProductRepository) {}

  async execute(productId: string, req?: any, query?: any): Promise<ProductDetails | null> {
    return this.productRepository.getProductDetailsById(productId, req, query);
  }
}
