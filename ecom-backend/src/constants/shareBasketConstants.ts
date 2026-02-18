/**
 * Constants for Share Basket functionality
 */

// Token Configuration
export const SHARE_TOKEN_LENGTH = 32; // bytes for crypto.randomBytes
export const SHARE_TOKEN_ENCODING = 'base64url' as const;
export const MAX_TOKEN_GENERATION_ATTEMPTS = 5;

// Expiration Configuration
export const SHARE_TOKEN_EXPIRY_DAYS = 30;
export const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

// Custom Object Configuration
export const CUSTOM_OBJECT_CONTAINER = 'share-basket-tokens';
export const CUSTOM_OBJECT_KEY_PREFIX = 'token-';

// Error Messages
export const ERROR_MESSAGES = {
  TOKEN_GENERATION_FAILED: 'Failed to generate unique share token after maximum attempts',
  CART_NOT_FOUND: 'Cart not found',
  SHARE_TOKEN_NOT_FOUND: 'Share token not found',
  SHARE_TOKEN_EXPIRED: 'Share token has expired',
  EMAIL_SEND_FAILED: 'Failed to send share basket email',
  INVALID_EMAIL: 'Invalid email address provided',
  INVALID_INPUT: 'Invalid input parameters',
  RATE_LIMIT_EXCEEDED: 'Too many requests, please try again later',
} as const;

// Success Messages
export const SUCCESS_MESSAGES = {
  TOKEN_CREATED: 'Share token created successfully',
  EMAIL_SENT: 'Share basket email sent successfully',
} as const;

// Rate Limiting Configuration
export const RATE_LIMIT_CONFIG = {
  WINDOW_MS: 15 * 60 * 1000, // 15 minutes
  MAX_REQUESTS: 10, // max 10 share requests per window
  EMAIL_WINDOW_MS: 15 * 60 * 1000, // 15 minutes
  EMAIL_MAX_REQUESTS: 5, // max 5 emails per window
} as const;

// Email Configuration
export const EMAIL_CONFIG = {
  TEMPLATE_NAME: 'share-basket',
  SUBJECT: 'Someone shared their basket with you!',
  MAX_MESSAGE_LENGTH: 500,
} as const;

// TypeScript Interfaces
export interface ShareTokenData {
  cartSnapshot: {
    lineItems: Array<{
      productId: string;
      variantId: number;
      quantity: number;
      name: any;
      price: any;
      totalPrice: any;
      customFields?: any;
    }>;
    totalPrice: any;
    currency: string;
  };
  senderEmail: string;
  senderName: string;
  sharedAt: string;
  expiresAt: string;
  viewCount: number;
}

export interface CreateShareTokenRequest {
  cartId: string;
  userId?: string;
}

export interface ShareBasketEmailRequest {
  shareToken: string;
  recipientEmail: string;
  senderName?: string;
  message?: string;
}

export interface SharedCartResponse {
  cartSnapshot: ShareTokenData['cartSnapshot'];
  expiresAt: string;
  viewCount: number;
}

// Product Configuration
export const PRODUCT_TYPE_IDS = {
  PASS: '245f0ef1-aa42-4822-aec3-b77791f57c56',
  ADDON: '2e2320cf-8fb9-4a67-898e-75714e566c7d',
} as const;

export const CUSTOM_FIELDS = {
  ASSOCIATION_KEY: 'association-key',
} as const;
