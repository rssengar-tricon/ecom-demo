import type { Product } from "../model";
import type { ProductRepository } from "../repo";

export class GetProductByIdUseCase {
  constructor(private productRepository: ProductRepository) {}

  async execute(productId: string, req?: any, res?: any, query?: any): Promise<Product | null> {
    return this.productRepository.getProductById(productId, req, res, query);
  }
}
