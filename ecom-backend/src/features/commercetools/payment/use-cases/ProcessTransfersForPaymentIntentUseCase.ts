import { PaymentRepository } from "../repo";
import { ProcessTransfersForPaymentIntentResponse } from "../ProcessTransfersForPaymentIntentResponse";

export class ProcessTransfersForPaymentIntentUseCase {
  constructor(private paymentRepository: PaymentRepository) {}

  async execute(paymentIntentId: string): Promise<ProcessTransfersForPaymentIntentResponse> {
    return this.paymentRepository.processTransfersForPaymentIntent(paymentIntentId);
  }
}
