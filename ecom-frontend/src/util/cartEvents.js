/**
 * Cart update event system for reactive cart updates across components.
 */
const CART_UPDATE_EVENT = 'CART_UPDATE_EVENT';

export const emitCartUpdate = (cart) => {
  const event = new CustomEvent(CART_UPDATE_EVENT, { detail: cart });
  window.dispatchEvent(event);
};

export const subscribeToCartUpdates = (callback) => {
  const handler = (e) => callback(e.detail);
  window.addEventListener(CART_UPDATE_EVENT, handler);
  return () => window.removeEventListener(CART_UPDATE_EVENT, handler);
};
