import type { OrderRepository } from "../repo";
import type { Order } from "../model";
import type { SendOrderConfirmationEmailUseCase } from "../../../email/application/use-cases/SendOrderConfirmationEmailUseCase";

export class CreateOrderUseCase {
  constructor(
    private orderRepository: OrderRepository,
    private sendOrderConfirmationEmailUseCase: SendOrderConfirmationEmailUseCase
  ) { }

  async execute(cartId: string, req?: any): Promise<Order> {
    const order = await this.orderRepository.createOrder(cartId, req);

    // Send card payment confirmation email (isInvoice: false)
    await this.sendOrderConfirmationEmailUseCase.execute({ order, isInvoice: false });
    console.log(`Card payment confirmation email sent for order ${order.id}`);

    return order;
  }
}
