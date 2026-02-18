import type { TaxCalculationRequest, TaxCalculationResponse } from "./model";

export interface TaxRepository {
  calculateTax(
    requestBody: TaxCalculationRequest,
    req?: any
  ): Promise<TaxCalculationResponse>;
}
