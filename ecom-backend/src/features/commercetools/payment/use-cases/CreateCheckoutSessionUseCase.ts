import type { PaymentRepository } from "../repo";
import type { CreateCheckoutSessionRequest } from "../CreateCheckoutSessionRequest";
import type { CreateCheckoutSessionResponse } from "../CreateCheckoutSessionResponse";

export class CreateCheckoutSessionUseCase {
  constructor(private paymentRepository: PaymentRepository) {}

  async execute(
    request: CreateCheckoutSessionRequest,
    req?: any
  ): Promise<CreateCheckoutSessionResponse> {
    return this.paymentRepository.createCheckoutSession(request, req);
  }
}
