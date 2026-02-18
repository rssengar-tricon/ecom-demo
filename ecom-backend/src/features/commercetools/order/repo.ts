import type {
  OrderListResponse,
  OrderByIdResponse,
  Order,
  OrderUpdateRequest,
} from "./model";

export interface OrderRepository {
  getOrderList(req?: any): Promise<OrderListResponse>;
  getOrderById(id: string, req?: any): Promise<OrderByIdResponse>;
  createOrder(cartId: string, req?: any): Promise<Order>;
  createOrderFromCart(cartId: string, cartVersion: number, req?: any): Promise<Order>;
  addPaymentToOrder(
    orderId: string,
    orderVersion: number,
    paymentDetails: {
      amount: { currencyCode: string; centAmount: number };
      stripePaymentIntentId: string;
      paymentMethodInfo?: { paymentInterface: string; method: string };
    },
    req?: any,
  ): Promise<Order>;
  checkAndSetAmberCountry(order: Order, cart: any, req?: any): Promise<Order>;
  updateOrder(orderId: string, orderUpdateRequest: OrderUpdateRequest, req?: any): Promise<Order>;
}
