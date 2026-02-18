import type { PaymentIntentResponse } from "../model";
import { PaymentRepository } from "../repo";

export class GetPaymentIntentByIdUseCase {
  constructor(private paymentRepository: PaymentRepository) {}

  async execute(paymentIntentId: string): Promise<PaymentIntentResponse> {
    return this.paymentRepository.getPaymentIntentById(paymentIntentId);
  }
}
