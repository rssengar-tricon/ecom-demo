import { Express, Request, Response } from "express";
import type { AppDeps } from "../../di/container";

/**
 * Mount auth feature routes. Call after app.use("/api", authenticatePingToken)
 * so that /api/* routes are protected. /ping-callback is mounted as-is (not under /api).
 */
export function mountAuthRoutes(app: Express, deps: AppDeps): void {
  app.get("/api/test-login", (req: Request, res: Response) => deps.authController.testLogin(req, res));
  app.post("/api/logout", (req: Request, res: Response) => deps.authController.logout(req, res));
  app.get("/api/login", (req: Request, res: Response) => deps.authController.login(req, res));
  app.get("/api/callback", (req: Request, res: Response) => deps.authController.callback(req, res));
  app.get("/api/me", (req: Request, res: Response) => deps.authController.me(req, res));
  app.get("/ping-callback", (req: Request, res: Response) => deps.authController.callback(req, res));
}
