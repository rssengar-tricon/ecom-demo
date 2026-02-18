export interface ProcessTransfersResult {
  storeKey: string;
  transferId?: string;
  amountUSD?: number;
  amountGBP?: number;
  currency: string;
  accountId: string;
  status: 'success' | 'failed';
  error?: string;
}

export interface ProcessTransfersResponse {
  message: string;
  sessionId: string;
  results: ProcessTransfersResult[];
}
