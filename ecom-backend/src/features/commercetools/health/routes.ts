import { Express, Request, Response } from "express";
import type { AppDeps } from "../../../di/container";

/** Public health route (no auth). Call before app.use("/api", authenticatePingToken). */
export function mountHealthRoutes(app: Express, deps: AppDeps): void {
  app.get("/api/health", (req: Request, res: Response) =>
    deps.healthController.health(req, res)
  );
}
