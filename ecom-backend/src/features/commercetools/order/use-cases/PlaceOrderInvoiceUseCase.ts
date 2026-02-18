import type { OrderRepository } from "../repo";
import { CommercetoolsCartRepository } from "../../cart/repo.commercetools";
import { SendOrderConfirmationEmailUseCase } from "../../../email/application/use-cases/SendOrderConfirmationEmailUseCase";

export interface PlaceOrderInvoiceRequest {
  cartId: string;
  cartVersion: number;
  invoiceConfig?: {
    paymentMethodsConfig?: string;
    invoiceMinThreshold?: { centAmount: number };
    invoiceCutoffDays?: number;
    startDate?: string;
    cardPaymentFailed?: boolean;
  };
}

export class PlaceOrderInvoiceUseCase {
  constructor(
    private orderRepository: OrderRepository,
    private cartRepository: CommercetoolsCartRepository,
    private sendOrderConfirmationEmailUseCase: SendOrderConfirmationEmailUseCase
  ) { }

  async execute(request: PlaceOrderInvoiceRequest, req?: any): Promise<{ orderId: string }> {
    const { cartId, cartVersion, invoiceConfig } = request;

    if (invoiceConfig) {
      // Check if this is a fallback due to card payment failure
      const isCardFallback = invoiceConfig.cardPaymentFailed === true;
      if (invoiceConfig.paymentMethodsConfig !== "card-and-invoice") {
        throw new Error("Invoice payment is not available for this event");
      }

      // Only validate threshold and cutoff if NOT a card payment fallback
      if (!isCardFallback) {
        const cart = await this.cartRepository.getCartModel(cartId, req);
        if (cart) {
          const thresholdCentAmount = invoiceConfig.invoiceMinThreshold?.centAmount || 0;

          // Handle both data structures for cart.totalPrice
          let cartTotal: number;
          if (typeof cart.totalPrice === 'object' && cart.totalPrice?.centAmount !== undefined) {
            cartTotal = cart.totalPrice.centAmount;
          } else if (typeof cart.totalPrice === 'number') {
            cartTotal = cart.totalPrice;
          } else {
            throw new Error("Invalid cart total format");
          }

          // Validate cart total is a valid number
          if (typeof cartTotal !== 'number' || isNaN(cartTotal)) {
            throw new Error("Cart total is not a valid number");
          }

          if (cartTotal <= thresholdCentAmount) {
            throw new Error("Cart total is below the invoice payment threshold");
          }
          const cutoffDays = invoiceConfig.invoiceCutoffDays || 0;
          if (cutoffDays > 0 && invoiceConfig.startDate) {
            const eventDate = new Date(invoiceConfig.startDate);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            eventDate.setHours(0, 0, 0, 0);
            const msPerDay = 1000 * 60 * 60 * 24;
            const daysUntilEvent = Math.floor((eventDate.getTime() - today.getTime()) / msPerDay);
            if (daysUntilEvent <= cutoffDays) {
              throw new Error("Invoice payment is no longer available for this event");
            }
          }
        }
      }
    }

    const order = await this.orderRepository.createOrderFromCart(cartId, cartVersion, req);

    try {
      await this.sendOrderConfirmationEmailUseCase.execute({
        order,
        req,
        isInvoice: true
      });
      console.log(`Invoice order confirmation email sent successfully for order ${order.id}`);
    } catch (error) {
      console.error("Failed to send invoice order confirmation email:", error);
      // Don't fail order creation if email fails
    }

    return { orderId: order.id };
  }
}
