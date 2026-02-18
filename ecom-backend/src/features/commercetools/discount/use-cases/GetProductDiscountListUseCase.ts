import type { ProductDiscountListResponse } from "../model";
import type { DiscountRepository } from "../repo";

export class GetProductDiscountListUseCase {
  constructor(private productDiscountRepository: DiscountRepository) {}

  async execute(req?: any): Promise<ProductDiscountListResponse> {
    return this.productDiscountRepository.getProductDiscountList(req);
  }
}
