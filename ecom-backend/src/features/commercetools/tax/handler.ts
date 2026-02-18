import { Request, Response } from "express";
import { CalculateTaxUseCase } from "./service";
import type { TaxCalculationRequest } from "./model";

export class TaxController {
  constructor(private calculateTaxUseCase: CalculateTaxUseCase) {}

  private normalize(value: unknown): string | undefined {
    if (Array.isArray(value)) return value[0];
    if (typeof value === "string") return value;
    return undefined;
  }

  async calculate(req: Request, res: Response) {
    try {
      const taxCalculationRequest: TaxCalculationRequest = req.body;

      if (
        !taxCalculationRequest ||
        typeof taxCalculationRequest !== "object" ||
        !taxCalculationRequest.data
      ) {
        return res.status(400).json({
          error: "Invalid or missing request body",
        });
      }

      const cartId =
        this.normalize(req.params?.cartId) ??
        this.normalize(req.query?.cartId) ??
        this.normalize(req.cookies?.cartId);

      if (cartId) {
        if (taxCalculationRequest.meta) {
          taxCalculationRequest.meta.requestId = cartId;
        }
        taxCalculationRequest.data.orderId = cartId;
      }

      const result = await this.calculateTaxUseCase.execute(
        taxCalculationRequest,
        req
      );

      if (!result) {
        return res.status(404).json({
          error: "Tax calculation result not found",
        });
      }

      res.json(result);
    } catch (error) {
      res.status(400).json({
        error: "Failed to calculate tax",
        details: error instanceof Error ? error.message : error,
      });
    }
  }
}
