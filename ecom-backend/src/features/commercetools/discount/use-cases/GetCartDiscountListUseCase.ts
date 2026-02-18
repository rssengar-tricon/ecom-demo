import type { CartDiscountListResponse } from "../model";
import type { DiscountRepository } from "../repo";

export class GetCartDiscountListUseCase {
  constructor(private discountRepository: DiscountRepository) {}

  async execute(req?: any): Promise<CartDiscountListResponse> {
    return this.discountRepository.getCartDiscountList(req);
  }
}
