export const TAX_MODE_EXTERNAL = "External";
/**
 * Cart Query Constants
 * Used for Commerce Tools API cart queries
 */

// Sort order for cart queries - sorts by last modified date in descending order
export const QUERY_SORT_BY = "lastModifiedAt desc";

// Limit number of results returned from cart queries
export const QUERY_LIMIT = 1;

// Cart state filter - only retrieve "Active" carts
export const QUERY_CART_STATE = "Active";

// Cart action type constants
export const ACTION_ADD_LINE_ITEM = "addLineItem" as const;
export const ACTION_CHANGE_LINE_ITEM_QUANTITY = "changeLineItemQuantity" as const;

// Share basket constants
export const SHARE_TOKEN_MAX_ATTEMPTS = 5;
export const SHARE_TOKEN_LENGTH = 32;
export const SHARE_EXPIRY_DAYS = 7;
export const SHARE_BASKET_CONTAINER = 'share-basket-tokens';
