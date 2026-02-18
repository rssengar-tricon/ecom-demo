export const TAX_MODE_EXTERNAL = "External";
export const QUERY_SORT_BY = "lastModifiedAt desc";
export const QUERY_LIMIT = 1;
export const QUERY_CART_STATE = "Active";
export const ACTION_ADD_LINE_ITEM = "addLineItem" as const;
export const ACTION_CHANGE_LINE_ITEM_QUANTITY = "changeLineItemQuantity" as const;
export const SHARE_TOKEN_MAX_ATTEMPTS = 5;
export const SHARE_TOKEN_LENGTH = 32;
export const SHARE_EXPIRY_DAYS = 7;
export const SHARE_BASKET_CONTAINER = "share-basket-tokens";

/**
 * Mapping from delegate-rate custom field values to CommerceTools customer group IDs
 * 
 * NOTE: This is a FALLBACK for legacy data. In properly configured systems,
 * the customer group should be directly available on lineItem.price.customerGroup.id
 * 
 * TODO: Remove this mapping once all line items use proper customer group references
 */
export const DELEGATE_RATE_TO_CUSTOMER_GROUP: { [key: string]: string } = {
  'Standard Rate': 'e3ff89cd-893b-44c7-8d55-c6e444921baa',
  'Large Fund Rate': 'eff4138b-8db7-4fbc-a8c2-bd15bf3efc73',
  'Emerging Fund Rate': '18167f3a-e586-4b98-9e2a-4d189b1f0cf9'
};
