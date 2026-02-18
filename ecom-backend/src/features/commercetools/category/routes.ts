import { Express, Request, Response } from "express";
import type { AppDeps } from "../../../di/container";

/** Protected category routes. Call after app.use("/api", authenticatePingToken). */
export function mountCategoryRoutes(app: Express, deps: AppDeps): void {
  app.get("/api/categories", (req: Request, res: Response) =>
    deps.categoryController.getCategories(req, res)
  );
  app.get("/api/categories/id/:id", (req: Request, res: Response) =>
    deps.categoryController.getCategory(req, res)
  );
  app.get("/api/categories/key/:key", (req: Request, res: Response) =>
    deps.categoryController.getCategory(req, res)
  );
}
