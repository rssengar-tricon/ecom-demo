import { Express, Request, Response } from "express";
import type { AppDeps } from "../../../di/container";

/** Protected customer-group routes. Call after app.use("/api", authenticatePingToken). */
export function mountCustomerGroupRoutes(app: Express, deps: AppDeps): void {
  app.get("/api/customer-groups", (req: Request, res: Response) =>
    deps.customerGroupController.getCustomerGroupList(req, res)
  );
}
