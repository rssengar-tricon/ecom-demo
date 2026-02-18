import type { ProductDiscount } from "../model";
import type { DiscountRepository } from "../repo";

export class GetProductDiscountByIdUseCase {
  constructor(private productDiscountRepository: DiscountRepository) {}

  async execute(id: string, req?: any): Promise<ProductDiscount> {
    return this.productDiscountRepository.getProductDiscountById(id, req);
  }
}
