/**
 * Checkout cart display helpers (store key resolution, etc.).
 */
import { getProductStoreMap } from '../../util/cartUtil';

export const getItemStoreKey = (item, cart) => {
  const productStoreMap = getProductStoreMap();
  if (productStoreMap[item.productId]) {
    return productStoreMap[item.productId];
  }
  if (item.distributionChannel?.obj?.key) {
    return item.distributionChannel.obj.key;
  }
  if (item.supplyChannel?.obj?.key) {
    return item.supplyChannel.obj.key;
  }
  if (cart.store?.key) {
    return cart.store.key;
  }
  const storeKey = sessionStorage.getItem('storeKey');
  if (storeKey) {
    return storeKey;
  }
  return 'default-store';
};
