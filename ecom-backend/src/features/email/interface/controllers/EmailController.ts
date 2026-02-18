import { Request, Response } from "express";
import { SendShareBasketEmailUseCase } from "../../application/use-cases/SendShareBasketEmailUseCase";

/**
 * Normalize value → string | undefined
 */
const normalize = (value: unknown): string | undefined => {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value[0];
  return undefined;
};

import { SendOrderConfirmationEmailUseCase } from "../../application/use-cases/SendOrderConfirmationEmailUseCase";

export class EmailController {
  constructor(
    private sendShareBasketEmailUseCase: SendShareBasketEmailUseCase,
    private sendOrderConfirmationEmailUseCase?: SendOrderConfirmationEmailUseCase
  ) {}

  async shareBasket(req: Request, res: Response): Promise<void> {
    try {
      const senderName = normalize(req.body?.senderName);
      const recipientEmail = normalize(req.body?.recipientEmail);
      const recipientName = normalize(req.body?.recipientName);
      const message = normalize(req.body?.message) ?? "";
      const shareUrl = normalize(req.body?.shareUrl);

      // Validate required fields
      if (!senderName || !recipientEmail || !shareUrl) {
        res.status(400).json({
          success: false,
          error:
            "Missing required fields: senderName, recipientEmail, and shareUrl are required",
        });
        return;
      }

      await this.sendShareBasketEmailUseCase.execute({
        senderName,
        recipientEmail,
        recipientName,
        message,
        shareUrl,
      });

      res.status(200).json({
        success: true,
        message: "Share basket email sent successfully",
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : "Failed to send email",
      });
    }
  }

  /** Debug: render templates with mock data and return img src info (no email sent). */
  async debugTemplates(req: Request, res: Response): Promise<void> {
    try {
      if (!this.sendOrderConfirmationEmailUseCase) {
        res.status(500).json({ success: false, error: "Feature not configured" });
        return;
      }
      const diagnostic = this.sendOrderConfirmationEmailUseCase.getTemplateDiagnostic();
      res.status(200).json(diagnostic);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : "Debug failed"
      });
    }
  }

  async sendOrderConfirmation(req: Request, res: Response): Promise<void> {
    try {
      if (!this.sendOrderConfirmationEmailUseCase) {
        res.status(500).json({ success: false, error: "Feature not configured" });
        return;
      }

      const { recipientEmail, orderNumber, customerEmail, isInvoice, products, paymentDueDuration } = req.body;

      if (!recipientEmail || !orderNumber || !customerEmail || !products) {
        res.status(400).json({
          success: false,
          error: "Missing required fields",
        });
        return;
      }

      await this.sendOrderConfirmationEmailUseCase.execute({
        recipientEmail,
        orderNumber,
        customerEmail,
        isInvoice,
        products,
        paymentDueDuration
      });

      res.status(200).json({
        success: true,
        message: "Order confirmation email sent successfully",
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : "Failed to send email",
      });
    }
  }
}
