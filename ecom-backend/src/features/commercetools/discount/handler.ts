import { Request, Response } from "express";
import {
  GetProductDiscountListUseCase,
  GetCartDiscountListUseCase,
  GetProductDiscountByIdUseCase,
} from "./service";

export class DiscountController {
  constructor(
    private getProductDiscountListUseCase: GetProductDiscountListUseCase,
    private getCartDiscountListUseCase?: GetCartDiscountListUseCase,
    private getProductDiscountByIdUseCase?: GetProductDiscountByIdUseCase
  ) {}

  async getProductDiscountList(req: Request, res: Response) {
    try {
      const discounts = await this.getProductDiscountListUseCase.execute(req);
      res.json(discounts);
    } catch (error) {
      res.status(500).json({
        error: "Failed to fetch product discount list",
        details: error instanceof Error ? error.message : error,
      });
    }
  }

  async getProductDiscountById(req: Request, res: Response) {
    try {
      const rawId = req.params?.id;
      const id =
        typeof rawId === "string"
          ? rawId
          : Array.isArray(rawId)
            ? rawId[0]
            : undefined;
      if (!id) {
        return res.status(400).json({ error: "id is required in params" });
      }
      const discounts = await this.getProductDiscountByIdUseCase?.execute(id, req);
      res.json(discounts);
    } catch (error) {
      res.status(500).json({
        error: "Failed to fetch product discount list",
        details: error instanceof Error ? error.message : error,
      });
    }
  }

  async getCartDiscountList(req: Request, res: Response) {
    try {
      if (!this.getCartDiscountListUseCase) {
        return res.status(500).json({ error: "GetCartDiscountListUseCase not configured" });
      }
      const discounts = await this.getCartDiscountListUseCase.execute(req);
      res.json(discounts);
    } catch (error) {
      res.status(500).json({
        error: "Failed to fetch cart discount list",
        details: error instanceof Error ? error.message : error,
      });
    }
  }
}
