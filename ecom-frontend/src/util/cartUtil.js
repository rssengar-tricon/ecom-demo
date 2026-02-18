/**
 * Cart util barrel: re-exports from modular cart/order/product APIs.
 * All consumers should import from this file only.
 */

export { isInvoicePaymentAvailable, isCardPaymentFailureEligibleForInvoice } from './cartEligibility';
export { emitCartUpdate, subscribeToCartUpdates } from './cartEvents';
export { getProductStoreMap, setProductStoreMapping, clearProductStoreMap } from './productStoreMap';
export { getAnonymousId } from './anonymousId';
export {
  getCart,
  resolveCartOnLogin,
  mergeAnonymousCart,
  updateCart,
  addItemsToCart,
  addToCart,
} from './cartApi';
export { getOrderById, ensureOrderExists, updateOrderCustomFields } from './orderApi';
export {
  getProductById,
  getCategoryById,
  getProductsByIds,
  getCategoriesByIds,
} from './productCategoryApi';
