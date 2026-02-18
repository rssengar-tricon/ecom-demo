import { Express, Request, Response } from "express";
import type { AppDeps } from "../../../di/container";

/** Protected tax routes. Call after app.use("/api", authenticatePingToken). */
export function mountTaxRoutes(app: Express, deps: AppDeps): void {
  app.post("/api/tax/calculate", (req: Request, res: Response) =>
    deps.taxController.calculate(req, res)
  );
}
