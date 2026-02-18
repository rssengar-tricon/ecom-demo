import { Express, Request, Response } from "express";
import type { AppDeps } from "../../../di/container";

export function mountStoreRoutes(app: Express, deps: AppDeps): void {
  app.get("/api/stores", (req: Request, res: Response) =>
    deps.storeController.getStoreList(req, res)
  );
  app.get("/api/stores/key/:key", (req: Request, res: Response) =>
    deps.storeController.getStoreByKey(req, res)
  );
}
