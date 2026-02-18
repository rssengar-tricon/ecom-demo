import type { OrderRepository } from "../repo";
import type { Order } from "../model";
import type { OrderUpdateRequest } from "../model";

export class UpdateOrderUseCase {
  constructor(private orderRepository: OrderRepository) {}

  async execute(orderId: string, orderUpdateRequest: OrderUpdateRequest, req?: any): Promise<Order> {
    return this.orderRepository.updateOrder(orderId, orderUpdateRequest, req);
  }
}
