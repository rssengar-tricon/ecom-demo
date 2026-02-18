import express, { Request, Response } from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import type { AppDeps } from "../di/container";
import { authenticatePingToken } from "../ping/authenticatePingToken";
import { mountAuthRoutes } from "../features/auth/routes";
import { mountEmailRoutes } from "../features/email/interface/email.routes";
import { mountCartPublicRoutes, mountCartRoutes } from "../features/commercetools/cart/routes";
import { mountProductPublicRoutes, mountProductRoutes } from "../features/commercetools/product/routes";
import { mountStoreRoutes } from "../features/commercetools/store/routes";
import { mountOrderRoutes } from "../features/commercetools/order/routes";
import { mountChannelRoutes } from "../features/commercetools/channel/routes";
import { mountCustomerGroupRoutes } from "../features/commercetools/customer-group/routes";
import { mountDiscountRoutes } from "../features/commercetools/discount/routes";
import { mountProjectRoutes, mountPublicProjectRoutes } from "../features/commercetools/project/routes";
import { mountTaxRoutes } from "../features/commercetools/tax/routes";
import { mountCategoryRoutes } from "../features/commercetools/category/routes";
import { mountPaymentRoutes } from "../features/commercetools/payment/routes";
import { mountHealthRoutes } from "../features/commercetools/health/routes";
import { handleStripeWebhook } from "../features/commercetools/payment/webhookHandler";

/**
 * Create and configure the Express app with feature route mounting.
 * Does not start the server. Call startServer(app, port) to listen.
 */
export function createApp(deps: AppDeps): express.Express {
  const app = express();

  // Stripe webhook MUST use raw body for signature verification - register before express.json()
  app.post(
    "/api/webhook",
    express.raw({ type: "application/json" }),
    async (req: Request, res: Response) => {
      const rawBody = (req as any).body;
      const sig = req.headers["stripe-signature"] as string | undefined;
      const result = await handleStripeWebhook(
        Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(rawBody || "{}", "utf8"),
        sig,
      );
      if (result.error) {
        return res.status(400).send(result.error);
      }
      res.json({ received: true });
    }
  );

  app.use(express.json());
  // 2. URL Encoded Parser (Standard)
  app.use(express.urlencoded({ extended: true }));

  // 3. Text Parser (REQUIRED for AWS SNS Handshakes)
  app.use(express.text({ type: 'text/plain' }));
  app.use(cookieParser());
  app.use(
    cors({
      origin: [process.env.FRONTEND_URL || "http://localhost:3000", "http://localhost:3001", "http://localhost:3002"],
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
      credentials: true,
    })
  );

  // Public health check (no authentication)
  mountHealthRoutes(app, deps);

  // Public share-basket and email routes (before auth)
  mountCartPublicRoutes(app, deps);
  mountEmailRoutes(app, deps);
  mountProductPublicRoutes(app, deps); // Public product endpoint for price sync
  mountPublicProjectRoutes(app, deps);

  // Secure all /api routes with Ping authentication
  app.use("/api", authenticatePingToken);

  // Feature routes (protected under /api where applicable)
  mountAuthRoutes(app, deps);
  mountCartRoutes(app, deps);
  mountProductRoutes(app, deps);
  mountStoreRoutes(app, deps);
  mountOrderRoutes(app, deps);
  mountChannelRoutes(app, deps);
  mountCustomerGroupRoutes(app, deps);
  mountDiscountRoutes(app, deps);
  mountProjectRoutes(app, deps);
  mountTaxRoutes(app, deps);
  mountCategoryRoutes(app, deps);
  mountPaymentRoutes(app, deps);

  // Global 404 for unmatched API routes
  app.use((req: Request, res: Response) => {
    res.status(404).json({ error: "API endpoint not found" });
  });

  return app;
}

/**
 * Start the HTTP server. Use createApp(deps) first to get the app.
 */
export function startServer(
  app: express.Express,
  port: number = parseInt(process.env.PORT || "3002", 10)
): ReturnType<express.Express["listen"]> {
  return app.listen(port, () => {
    console.log(`Backend middleware running on port ${port}`);
  });
}
