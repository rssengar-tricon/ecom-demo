import type {
  CreatePaymentIntentRequest,
  CreatePaymentIntentResponse,
  ProcessTransfersResponse,
  CheckoutSessionResponse,
  PaymentIntentResponse,
  ProcessTransfersForPaymentIntentResponse,
  CreatePaymentRequest,
  Payment,
} from "./model";
import type { CreateCheckoutSessionRequest } from "./CreateCheckoutSessionRequest";
import type { CreateCheckoutSessionResponse } from "./CreateCheckoutSessionResponse";

export interface PaymentRepository {
  createPaymentIntent(
    request: CreatePaymentIntentRequest,
    req?: any
  ): Promise<CreatePaymentIntentResponse>;
  getCheckoutSessionById(sessionId: string): Promise<CheckoutSessionResponse>;
  getPaymentIntentById(paymentIntentId: string): Promise<PaymentIntentResponse>;
  processTransfers(sessionId: string): Promise<ProcessTransfersResponse>;
  processTransfersForPaymentIntent(
    paymentIntentId: string
  ): Promise<ProcessTransfersForPaymentIntentResponse>;
  createPayment(paymentData: CreatePaymentRequest, req?: any): Promise<Payment>;
  createCheckoutSession(
    request: CreateCheckoutSessionRequest,
    req?: any
  ): Promise<CreateCheckoutSessionResponse>;
}
