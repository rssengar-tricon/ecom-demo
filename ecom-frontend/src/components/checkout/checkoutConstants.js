/**
 * Checkout UI constants and pure helpers.
 */

export const getStoreIcon = (storeKey) => {
  if (storeKey?.toLowerCase().includes('b2b')) {
    return '';
  }
  if (storeKey?.toLowerCase().includes('b2c')) {
    return '';
  }
  return '';
};
