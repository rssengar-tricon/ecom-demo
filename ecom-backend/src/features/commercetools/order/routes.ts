import { Express, Request, Response } from "express";
import type { AppDeps } from "../../../di/container";

/** Protected order routes. Call after app.use("/api", authenticatePingToken). */
export function mountOrderRoutes(app: Express, deps: AppDeps): void {
  app.get("/api/orders", (req: Request, res: Response) =>
    deps.orderController.getOrderList(req, res)
  );
  app.get("/api/orders/:id", (req: Request, res: Response) =>
    deps.orderController.getOrderById(req, res)
  );
  app.post("/api/orders", (req: Request, res: Response) =>
    deps.orderController.createOrder(req, res)
  );
  app.post("/api/place-order-invoice", (req: Request, res: Response) =>
    deps.orderController.placeOrderInvoice(req, res)
  );
  app.put("/api/orders/:orderId", (req: Request, res: Response) =>
    deps.orderController.updateOrder(req, res)
  );
}
