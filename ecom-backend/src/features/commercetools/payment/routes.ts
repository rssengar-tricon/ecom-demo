import { Express, Request, Response } from "express";
import type { AppDeps } from "../../../di/container";

/** Protected payment routes. Call after app.use("/api", authenticatePingToken). */
export function mountPaymentRoutes(app: Express, deps: AppDeps): void {
  app.post("/api/create-checkout-session", (req: Request, res: Response) =>
    deps.paymentController.createCheckoutSession(req, res)
  );
  app.post("/api/create-payment-intent", (req: Request, res: Response) =>
    deps.paymentController.createPaymentIntent(req, res)
  );
  app.post("/api/process-transfers/:sessionId", (req: Request, res: Response) =>
    deps.paymentController.processTransfers(req, res)
  );
  app.get("/api/checkout-session/:sessionId", (req: Request, res: Response) =>
    deps.paymentController.getCheckoutSession(req, res)
  );
  app.get("/api/payment-intent/:id", (req: Request, res: Response) =>
    deps.paymentController.getPaymentIntent(req, res)
  );
  app.post("/api/process-transfers-for-payment-intent/:id", (req: Request, res: Response) =>
    deps.paymentController.processTransfersForPaymentIntent(req, res)
  );
  app.post("/api/payment/create", (req: Request, res: Response) =>
    deps.paymentController.createPayment(req, res)
  );
}
