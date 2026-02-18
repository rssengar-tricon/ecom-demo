/**
 * Product-to-store mapping in session storage (multi-store carts).
 */
const PRODUCT_STORE_MAP_KEY = 'productStoreMap';

export const getProductStoreMap = () => {
  try {
    const map = sessionStorage.getItem(PRODUCT_STORE_MAP_KEY);
    return map ? JSON.parse(map) : {};
  } catch (e) {
    return {};
  }
};

export const setProductStoreMapping = (productId, storeKey) => {
  const map = getProductStoreMap();
  map[productId] = storeKey;
  sessionStorage.setItem(PRODUCT_STORE_MAP_KEY, JSON.stringify(map));
};

export const clearProductStoreMap = () => {
  sessionStorage.removeItem(PRODUCT_STORE_MAP_KEY);
};
