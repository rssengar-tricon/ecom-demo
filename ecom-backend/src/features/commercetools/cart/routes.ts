import { Express, Request, Response } from "express";
import type { AppDeps } from "../../../di/container";

/** Public cart routes (share basket). Call before app.use("/api", authenticatePingToken). */
export function mountCartPublicRoutes(app: Express, deps: AppDeps): void {
  app.post("/api/cart/create-share-token", (req: Request, res: Response) =>
    deps.cartController.createShareToken(req, res)
  );
  app.get("/api/cart/shared/:shareToken", (req: Request, res: Response) =>
    deps.cartController.getSharedCart(req, res)
  );
  app.post("/api/cart/sync-prices", (req: Request, res: Response) =>
    deps.cartController.syncCartPrices(req, res)
  );
  app.post("/api/cart/add", (req: Request, res: Response) =>
    deps.cartController.addItem(req, res)
  );
  app.post("/api/cart/update", (req: Request, res: Response) =>
    deps.cartController.updateItem(req, res)
  );
  app.get("/api/cart", (req: Request, res: Response) =>
    deps.cartController.getCart(req, res)
  );
  app.post("/api/cart/merge", (req: Request, res: Response) =>
    deps.cartController.mergeCarts(req, res)
  );
  app.post("/api/cart/actions", (req: Request, res: Response) =>
    deps.cartController.executeActions(req, res)
  );
}

/** Protected cart routes. Call after app.use("/api", authenticatePingToken). */
export function mountCartRoutes(app: Express, deps: AppDeps): void {
  // Only keeping specific feature routes if any needed here
  // Currently all used routes are public/hybrid mounted in mountCartPublicRoutes
  // If no protected routes remain, we can leave this empty or remove it.
  // Actually, let's keep the function signature to avoid breaking caller.
}
