import type { OrderRepository } from "../repo";
import type { OrderByIdResponse } from "../model";

export class GetOrderByIdUseCase {
  constructor(private orderRepository: OrderRepository) {}

  async execute(id: string, req?: any): Promise<OrderByIdResponse> {
    return this.orderRepository.getOrderById(id, req);
  }
}
