import type { ProductRepository } from "../repo";
import type { ProductDetails } from "../model";

export class GetProductByKeyUseCase {
  constructor(private productRepository: ProductRepository) {}

  async execute(key: string, req?: any, query?: any): Promise<ProductDetails | null> {
    return this.productRepository.getProductByKey(key, req, query);
  }
}
