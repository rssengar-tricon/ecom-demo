import type { TaxRepository } from "../repo";
import type { TaxCalculationRequest, TaxCalculationResponse } from "../model";

export class CalculateTaxUseCase {
  constructor(private taxRepository: TaxRepository) {}

  async execute(request: TaxCalculationRequest, req?: any): Promise<TaxCalculationResponse> {
    return this.taxRepository.calculateTax(request, req);
  }
}
