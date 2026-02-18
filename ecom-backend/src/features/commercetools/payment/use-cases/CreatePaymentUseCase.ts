import { PaymentRepository } from "../repo";
import type { CreatePaymentRequest, Payment } from "../model";

export class CreatePaymentUseCase {
    constructor(private paymentRepository: PaymentRepository) { }

    async execute(request: CreatePaymentRequest, req?: any): Promise<Payment> {
        return this.paymentRepository.createPayment(request, req);
    }
}
