import * as fs from "fs";
import * as path from "path";
import { Express, Request, Response } from "express";
import type { AppDeps } from "../../../di/container";

/** Safe segment for icon category/name (no path traversal). */
const SAFE_SEGMENT = /^[a-zA-Z0-9_-]+$/;

function normalize(value: unknown): string | undefined {
  if (Array.isArray(value)) return value[0];
  if (typeof value === "string") return value;
  return undefined;
}
/**
 * Mount email feature routes (public). Call before app.use("/api", authenticatePingToken).
 */
export function mountEmailRoutes(app: Express, deps: AppDeps): void {
  app.post("/api/email/share-basket", (req: Request, res: Response) =>
    deps.emailController.shareBasket(req, res)
  );
  // Debug: inspect rendered template img srcs (no auth, for image debugging)
  app.get("/api/email/debug-templates", (req: Request, res: Response) =>
    deps.emailController.debugTemplates(req, res)
  );
  // Send order confirmation email (e.g. resend or test); no auth for easier testing
  app.post("/api/email/order-confirmation", (req: Request, res: Response) =>
    deps.emailController.sendOrderConfirmation(req, res)
  );
  // Serve icon SVGs for email (absolute URLs so clients don't block them)
  app.get("/api/email/icons/:category/:name", (req: Request, res: Response) => {
    const category = normalize(req.params.category);
    const name = normalize(req.params.name);

    if (!category || !name) {
      res.status(400).json({ error: "Invalid icon parameters" });
      return;
    }
    if (!SAFE_SEGMENT.test(category) || !SAFE_SEGMENT.test(name)) {
      res.status(400).json({ error: "Invalid icon path" });
      return;
    }
    const iconsDir = path.join(__dirname, "..", "infrastructure", "templates", "assets", "icons");
    const filePath = path.join(iconsDir, category, `${name}.svg`);
    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: "Icon not found" });
      return;
    }
    res.setHeader("Content-Type", "image/svg+xml");
    res.setHeader("Cache-Control", "public, max-age=86400");
    res.sendFile(path.resolve(filePath));
  });
}
