import { Request, Response } from "express";
import {
  CreatePaymentIntentUseCase,
  CreateCheckoutSessionUseCase,
  GetCheckoutSessionByIdUseCase,
  ProcessTransfersUseCase,
  ProcessTransfersForPaymentIntentUseCase,
  GetPaymentIntentByIdUseCase,
  CreatePaymentUseCase,
} from "./service";
import type { CreatePaymentIntentRequest, CreatePaymentRequest } from "./model";

export class PaymentController {
  constructor(
    private createPaymentIntentUseCase: CreatePaymentIntentUseCase,
    private createCheckoutSessionUseCase: CreateCheckoutSessionUseCase,
    private getCheckoutSessionByIdUseCase: GetCheckoutSessionByIdUseCase,
    private processTransfersUseCase: ProcessTransfersUseCase,
    private processTransfersForPaymentIntentUseCase: ProcessTransfersForPaymentIntentUseCase,
    private getPaymentIntentByIdUseCase: GetPaymentIntentByIdUseCase,
    private createPaymentUseCase: CreatePaymentUseCase,
  ) { }

  async processTransfers(req: Request, res: Response) {
    try {
      const sessionIdRaw = req.params.sessionId;
      const sessionId = Array.isArray(sessionIdRaw) ? sessionIdRaw[0] : sessionIdRaw;

      if (!sessionId) {
        return res.status(400).json({ error: "sessionId is required" });
      }

      const result = await this.processTransfersUseCase.execute(sessionId);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async createPaymentIntent(req: Request, res: Response) {
    try {
      const cartIdRaw = req.cookies.cartId || req.body.cartId || req.query.cartId;
      const cartId = Array.isArray(cartIdRaw) ? cartIdRaw[0] : cartIdRaw;

      if (!cartId) {
        return res.status(400).json({
          error: "cartId is required (cookie, body, or query)",
        });
      }

      const createPaymentIntent: CreatePaymentIntentRequest = {
        cartId,
        productStoreMap: req.body.productStoreMap,
        taxSummary: req.body.taxSummary,
        subtotal: req.body.subtotal,
        taxAmount: req.body.taxAmount,
        taxRate: req.body.taxRate,
        grandTotal: req.body.grandTotal,
        discountAmount: req.body.discountAmount,
      };

      const response = await this.createPaymentIntentUseCase.execute(
        createPaymentIntent,
        req
      );

      if (response?.paymentIntentId) {
        res.cookie("paymentIntentId", response.paymentIntentId, {
          httpOnly: false,
          path: "/",
        });
      }

      res.json(response);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getCheckoutSession(req: Request, res: Response) {
    try {
      const sessionIdRaw =
        req.params.sessionId ?? req.cookies.sessionId ?? req.query.session_id;
      const sessionId = Array.isArray(sessionIdRaw) ? sessionIdRaw[0] : sessionIdRaw;

      if (!sessionId) {
        return res
          .status(400)
          .json({ error: "sessionId is required (params, cookie, or query)" });
      }

      const session =
        await this.getCheckoutSessionByIdUseCase.execute(sessionId);

      res.json(session);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async processTransfersForPaymentIntent(req: Request, res: Response) {
    try {
      const idRaw = req.params.id;
      const id = Array.isArray(idRaw) ? idRaw[0] : idRaw;

      if (!id) {
        return res
          .status(400)
          .json({ error: "paymentIntentId is required" });
      }

      const result =
        await this.processTransfersForPaymentIntentUseCase.execute(id);

      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async getPaymentIntent(req: Request, res: Response) {
    try {
      const idRaw = req.params.id;
      const id = Array.isArray(idRaw) ? idRaw[0] : idRaw;

      if (!id) {
        return res.status(400).json({ error: "id is required" });
      }

      const paymentIntent =
        await this.getPaymentIntentByIdUseCase.execute(id);
      res.json(paymentIntent);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }

  async createCheckoutSession(req: Request, res: Response) {
    try {
      const { cartId, productStoreMap, taxSummary } = req.body;
      if (!cartId) {
        return res.status(400).json({ error: "Cart ID is required" });
      }
      const response = await this.createCheckoutSessionUseCase.execute(
        { cartId, productStoreMap, taxSummary },
        req
      );
      res.json(response);
    } catch (error: any) {
      res.status(500).json({
        error: "Failed to create checkout session",
        message: error?.message,
      });
    }
  }

  async createPayment(req: Request, res: Response) {
    try {
      const paymentData: CreatePaymentRequest = req.body;
      const payment = await this.createPaymentUseCase.execute(paymentData, req);
      res.status(201).json(payment);
    } catch (error: any) {
      res.status(500).json({
        error: "Failed to create payment",
        details: error instanceof Error ? error.message : error
      });
    }
  }
}
