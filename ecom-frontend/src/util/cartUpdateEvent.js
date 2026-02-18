// Simple event emitter for cart updates
const cartUpdateListeners = new Set();

export const subscribeToCartUpdates = (callback) => {
  cartUpdateListeners.add(callback);
  return () => {
    cartUpdateListeners.delete(callback);
  };
};

export const notifyCartUpdate = () => {
  cartUpdateListeners.forEach(callback => callback());
};
