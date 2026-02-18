import { Express, Request, Response } from "express";
import type { AppDeps } from "../../../di/container";

/** Protected discount routes. Call after app.use("/api", authenticatePingToken). */
export function mountDiscountRoutes(app: Express, deps: AppDeps): void {
  app.get("/api/product-discounts", (req: Request, res: Response) =>
    deps.discountController.getProductDiscountList(req, res)
  );
  app.get("/api/product-discounts/:id", (req: Request, res: Response) =>
    deps.discountController.getProductDiscountById(req, res)
  );
  app.get("/api/cart-discounts", (req: Request, res: Response) =>
    deps.discountController.getCartDiscountList(req, res)
  );
}
