import type { Product } from "../model";
import type { ProductRepository } from "../repo";

export class GetProductsUseCase {
  constructor(private productRepository: ProductRepository) {}

  async execute(req?: any, res?: any, query?: any): Promise<Product[]> {
    return this.productRepository.getProducts(req, res, query);
  }
}
