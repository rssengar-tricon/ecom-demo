import { Express, Request, Response } from "express";
import type { AppDeps } from "../../../di/container";

/** Protected channel routes. Call after app.use("/api", authenticatePingToken). */
export function mountChannelRoutes(app: Express, deps: AppDeps): void {
  app.get("/api/channels", (req: Request, res: Response) =>
    deps.channelController.getChannelList(req, res)
  );
}
