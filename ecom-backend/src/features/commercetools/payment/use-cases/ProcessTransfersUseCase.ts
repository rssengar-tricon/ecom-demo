import { PaymentRepository } from "../repo";
import type { ProcessTransfersResponse } from "../model";

export class ProcessTransfersUseCase {
  constructor(private paymentRepository: PaymentRepository) {}

  async execute(sessionId: string): Promise<ProcessTransfersResponse> {
    return this.paymentRepository.processTransfers(sessionId);
  }
}
