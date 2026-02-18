import { Express, Request, Response } from "express";
import type { AppDeps } from "../../../di/container";

/** Public product routes (for price sync). Call before app.use("/api", authenticatePingToken). */
export function mountProductPublicRoutes(app: Express, deps: AppDeps): void {
  // Public product endpoint for price sync - no authentication required
  app.get("/api/products/:id", (req: Request, res: Response) =>
    deps.productController.getProductDetailsById(req, res)
  );
}

/** Protected product routes. Call after app.use("/api", authenticatePingToken). */
export function mountProductRoutes(app: Express, deps: AppDeps): void {
  app.get("/api/products/key/:key", (req: Request, res: Response) =>
    deps.productController.getProductByKey(req, res)
  );
  app.get("/api/products", (req: Request, res: Response) =>
    deps.productController.getProductsWithQuery(req, res)
  );
  app.get("/api/product-projections/:id", (req: Request, res: Response) =>
    deps.productController.getProductById(req, res)
  );
  app.get("/api/product-projections", (req: Request, res: Response) =>
    deps.productController.getProducts(req, res)
  );
  app.get("/api/product-selections", (req: Request, res: Response) =>
    deps.productController.getProductSelections(req, res)
  );
  app.get("/api/product-selections/:id/products", (req: Request, res: Response) =>
    deps.productController.getProductsBySelectionId(req, res)
  );
}
