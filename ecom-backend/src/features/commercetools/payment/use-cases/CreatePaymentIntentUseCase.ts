import { PaymentRepository } from "../repo";
import { CreatePaymentIntentRequest } from "../CreatePaymentIntentRequest";
import type { CreatePaymentIntentResponse } from "../model";

export class CreatePaymentIntentUseCase {
  constructor(private paymentRepository: PaymentRepository) {}

  async execute(request: CreatePaymentIntentRequest, req?: any): Promise<CreatePaymentIntentResponse> {
    return this.paymentRepository.createPaymentIntent(request, req);
  }
}
