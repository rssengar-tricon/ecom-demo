import type { ProductRepository } from "../repo";
import type { ProductDetailsWithQuery } from "../model";

export class GetProductDetailsByQueryUseCase {
  constructor(private productRepository: ProductRepository) {}

  async execute(req?: any, query?: any): Promise<ProductDetailsWithQuery> {
    return this.productRepository.getProductDetailsWithQuery(req, query);
  }
}
