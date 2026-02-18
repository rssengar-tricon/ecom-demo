export interface ProcessTransfersForPaymentIntentResult {
  storeKey: string;
  status: string;
  transferId?: string;
  error?: string;
}

export interface ProcessTransfersForPaymentIntentResponse {
  message: string;
  results: ProcessTransfersForPaymentIntentResult[];
  transfers?: any[];
  error?: string;
}
