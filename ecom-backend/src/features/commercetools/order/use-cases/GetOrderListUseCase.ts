import type { OrderRepository } from "../repo";
import type { OrderListResponse } from "../model";

export class GetOrderListUseCase {
  constructor(private orderRepository: OrderRepository) {}

  async execute(req?: any): Promise<OrderListResponse> {
    return this.orderRepository.getOrderList(req);
  }
}
