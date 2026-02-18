import { Express, Request, Response } from "express";
import type { AppDeps } from "../../../di/container";

export function mountPublicProjectRoutes(app: Express, deps: AppDeps): void {
  app.post("/api/qr/trigger", (req: Request, res: Response) =>
    deps.projectController.handleMessage(req, res)
  );
}

/** Protected project routes. Call after app.use("/api", authenticatePingToken). */
export function mountProjectRoutes(app: Express, deps: AppDeps): void {
  app.get("/api/project", (req: Request, res: Response) =>
    deps.projectController.getProject(req, res)
  );
}
