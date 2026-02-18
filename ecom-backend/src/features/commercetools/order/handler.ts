import { Request, Response } from "express";
import {
  GetOrderListUseCase,
  GetOrderByIdUseCase,
  CreateOrderUseCase,
  UpdateOrderUseCase,
  PlaceOrderInvoiceUseCase,
} from "./service";
import type { OrderUpdateRequest } from "./model";

export class OrderController {
  constructor(
    private getOrderListUseCase: GetOrderListUseCase,
    private getOrderByIdUseCase?: GetOrderByIdUseCase,
    private createOrderUseCase?: CreateOrderUseCase,
    private updateOrderUseCase?: UpdateOrderUseCase,
    private placeOrderInvoiceUseCase?: PlaceOrderInvoiceUseCase
  ) {}

  private normalize(value: unknown): string | undefined {
    if (Array.isArray(value)) return value[0];
    if (typeof value === "string") return value;
    return undefined;
  }

  async getOrderList(req: Request, res: Response) {
    try {
      const orders = await this.getOrderListUseCase.execute(req);
      res.json(orders);
    } catch (error) {
      res.status(400).json({
        error: "Failed to fetch order list",
        details: error instanceof Error ? error.message : error,
      });
    }
  }

  async getOrderById(req: Request, res: Response) {
    try {
      const id =
        this.normalize(req.cookies?.id) ??
        this.normalize(req.params?.id) ??
        this.normalize(req.query?.id);

      if (!id) {
        return res.status(400).json({
          error: "Order id is required in cookie, params, or query",
        });
      }

      if (!this.getOrderByIdUseCase) {
        return res.status(500).json({ error: "GetOrderByIdUseCase not configured" });
      }

      const order = await this.getOrderByIdUseCase.execute(id, req);

      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }

      res.json(order);
    } catch (error) {
      res.status(400).json({
        error: "Failed to fetch order by id",
        details: error instanceof Error ? error.message : error,
      });
    }
  }

  async createOrder(req: Request, res: Response) {
    try {
      const cartId =
        this.normalize(req.cookies?.cartId) ??
        this.normalize(req.body?.cartId) ??
        this.normalize(req.body?.cart?.id) ??
        this.normalize(req.query?.cartId);

      if (!cartId) {
        return res.status(400).json({
          error: "cartId is required (cookie, body, or query)",
        });
      }

      if (!this.createOrderUseCase) {
        return res.status(500).json({ error: "CreateOrderUseCase not configured" });
      }

      const order = await this.createOrderUseCase.execute(cartId, req);

      if (!order) {
        return res.status(404).json({ error: "Order creation failed" });
      }

      res.json(order);
    } catch (error) {
      return res.status(400).json({ error: (error as Error).message });
    }
  }

  async placeOrderInvoice(req: Request, res: Response) {
    try {
      const { cartId, cartVersion, invoiceConfig } = req.body;
      if (!cartId || cartVersion === undefined) {
        return res.status(400).json({ error: "Missing cartId or cartVersion" });
      }
      if (!this.placeOrderInvoiceUseCase) {
        return res.status(500).json({ error: "PlaceOrderInvoiceUseCase not configured" });
      }
      const result = await this.placeOrderInvoiceUseCase.execute(
        { cartId, cartVersion, invoiceConfig },
        req
      );
      res.json(result);
    } catch (error: any) {
      const isValidation = error?.message?.includes("threshold") || error?.message?.includes("available") || error?.message?.includes("not available");
      res.status(isValidation ? 400 : 500).json({
        error: error?.message || "Failed to place invoice order",
      });
    }
  }

  async updateOrder(req: Request, res: Response) {
    try {
      const orderId = this.normalize(req.params?.orderId);
      if (!orderId) {
        return res.status(400).json({
          error: "Order id is required in cookie, params, or query",
        });
      }
      const orderUpdateRequest: OrderUpdateRequest = req.body;
      if (!this.updateOrderUseCase) {
        return res.status(500).json({ error: "UpdateOrderUseCase not configured" });
      }
      const order = await this.updateOrderUseCase.execute(orderId, orderUpdateRequest, req);
      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }
      res.json(order);
    } catch (error) {
      return res.status(400).json({
        error: (error as Error).message,
      });
    }
  }
}
