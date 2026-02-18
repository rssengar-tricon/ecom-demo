import type { ProductRepository } from "../repo";
import type { ProductSelection } from "../model";

export class GetProductSelectionsUseCase {
  constructor(private productSelectionsRepository: ProductRepository) {}

  async execute(req?: any, query?: any): Promise<ProductSelection[]> {
    return this.productSelectionsRepository.getProductSelections(req, query);
  }
}
