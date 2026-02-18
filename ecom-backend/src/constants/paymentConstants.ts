export const PAYMENT_STATUS_SKIPPED = 'skipped';
export const PAYMENT_STATUS_ALREADY_TRANSFERRED = 'already_transferred';
export const PAYMENT_METADATA_PAYMENT_INTENT_ID = 'paymentIntentId';
export const PAYMENT_TRANSFER_SOURCE_ENDPOINT = 'manual_process_endpoint';
export const PAYMENT_MESSAGE_ALREADY_TRANSFERRED = 'Transfers already processed';
export const PAYMENT_MESSAGE_SKIPPED = 'Single store payment or no transfer details';
export const PAYMENT_MESSAGE_FAILED = 'Payment not completed yet';
// Stripe/Payment keys and expand fields
export const PAYMENT_STATUS_PAID = 'paid';
export const PAYMENT_EXPAND_PAYMENT_INTENT = 'payment_intent';
export const PAYMENT_EXPAND_LINE_ITEMS = 'line_items';
export const PAYMENT_METADATA_STORE_STRIPE_MAPPING = 'storeStripeMapping';
// Status values
export const PAYMENT_STATUS_SUCCESS = 'success';
export const PAYMENT_STATUS_FAILED = 'failed';
// Messages
export const PAYMENT_MESSAGE_TRANSFERS_PROCESSED = 'Transfers processed';
export const PAYMENT_MESSAGE_ERROR_PROCESSING_TRANSFERS = 'Error processing transfers';
export const PAYMENT_MESSAGE_FAILED_TO_CREATE_INTENT = 'Failed to create payment intent';
export const PAYMENT_MESSAGE_FAILED_TO_FETCH_SESSION = 'Failed to fetch session';
export const PAYMENT_MESSAGE_FAILED_TO_FETCH_INTENT = 'Failed to fetch payment intent';
// Metadata keys (for dynamic access)
export const PAYMENT_METADATA_SESSION_ID = 'sessionId';
export const STRIPE_PLATFORM_CURRENCY = 'gbp';
export const STRIPE_PLATFORM_FEE_PERCENTAGE = 0.1; // Example: 10% platform fee
export const STRIPE_USD_TO_GBP_RATE = 0.79; // Example: 1 USD = 0.79 GBP
export const PAYMENT_ERROR_INVALID_CART = 'Invalid or empty cart';
export const PAYMENT_ERROR_NO_TRANSFER_DETAILS = 'No transfer details found in session';
export const PAYMENT_ERROR_NOT_PAID = 'Payment not completed yet';
export const PAYMENT_ERROR_ALREADY_PROCESSING = 'Transfers already being processed for this session';
export const PAYMENT_ERROR_ALREADY_PROCESSED = 'Transfers already processed';
export const PAYMENT_ERROR_SINGLE_STORE = 'Single store payment - funds already transferred directly to connected account';
export const PAYMENT_TYPE_SINGLE_STORE = 'single_store_payment';
export const PAYMENT_TYPE_MULTI_STORE = 'multi_store_payment';
export const PAYMENT_TRANSFER_SOURCE = 'manual_process_transfers';
export const PAYMENT_DEFAULT_CURRENCY = 'usd';
export const PAYMENT_DEFAULT_STORE_KEY = 'default';
export const PAYMENT_TRANSFER_GROUP = 'transfer_group';
export const PAYMENT_METADATA_ORIGINAL_AMOUNT_USD = 'originalAmountUSD';
export const PAYMENT_METADATA_CONVERTED_AMOUNT_GBP = 'convertedAmountGBP';
export const PAYMENT_METADATA_PLATFORM_FEE = 'platformFee';
export const PAYMENT_METADATA_STORE_KEY = 'storeKey';
