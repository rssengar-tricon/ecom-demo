import type { CheckoutSessionResponse } from "../model";
import { PaymentRepository } from "../repo";

export class GetCheckoutSessionByIdUseCase {
  constructor(private paymentRepository: PaymentRepository) {}

  async execute(sessionId: string): Promise<CheckoutSessionResponse> {
    return this.paymentRepository.getCheckoutSessionById(sessionId);
  }
}
