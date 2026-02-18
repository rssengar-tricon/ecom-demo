export const CART_STATE_ACTIVE = "Active";

/**
 * LEGACY FALLBACK: Mapping from delegate-rate to customer group IDs
 * Prefer using item.variant.prices directly when available
 * TODO: Remove once all data migrated to proper customer group references
 */
export const DELEGATE_RATE_TO_CUSTOMER_GROUP = {
  'Standard Rate': 'e3ff89cd-893b-44c7-8d55-c6e444921baa',
  'Large Fund Rate': 'eff4138b-8db7-4fbc-a8c2-bd15bf3efc73',
  'Emerging Fund Rate': '18167f3a-e586-4b98-9e2a-4d189b1f0cf9'
};

/**
 * Default customer group ID for Standard Rate (fallback)
 */
export const DEFAULT_CUSTOMER_GROUP_ID = 'e3ff89cd-893b-44c7-8d55-c6e444921baa';
