/**
 * Product and category API: get by id, get by ids (batch).
 * Uses core API client for all HTTP.
 */
import * as api from '../core/api';
import { PRODUCTS, PRODUCTS_BY_ID, CATEGORIES, CATEGORIES_BY_ID } from '../constants/api';

export const getProductById = async (productId) => {
  try {
    const res = await api.get(PRODUCTS_BY_ID(productId));
    if (!res.ok) return null;
    return await res.json();
  } catch (e) {
    console.error('Error fetching product:', e);
    return null;
  }
};

export const getCategoryById = async (categoryId) => {
  try {
    const res = await api.get(CATEGORIES_BY_ID(categoryId));
    if (!res.ok) return null;
    return await res.json();
  } catch (e) {
    console.error('Error fetching category:', e);
    return null;
  }
};

export const getProductsByIds = async (productIds) => {
  if (!productIds || productIds.length === 0) {
    return [];
  }

  const uniqueIds = [...new Set(productIds)];
  const whereClause = `id in ("${uniqueIds.join('", "')}")`;

  try {
    const res = await api.get(PRODUCTS, {
      where: whereClause,
      limit: String(uniqueIds.length),
      expand: 'masterData.current.masterVariant.prices[*].discounted.discount',
    });

    if (!res.ok) return [];
    const data = await res.json();
    return data.results || [];
  } catch (e) {
    console.error('Error fetching products by IDs:', e);
    return [];
  }
};

export const getCategoriesByIds = async (categoryIds) => {
  if (!categoryIds || categoryIds.length === 0) {
    return [];
  }

  const uniqueIds = [...new Set(categoryIds)];
  const whereClause = `id in ("${uniqueIds.join('", "')}")`;

  try {
    const res = await api.get(CATEGORIES, {
      where: whereClause,
      limit: String(uniqueIds.length),
    });

    if (!res.ok) return [];
    const data = await res.json();
    return data.results || [];
  } catch (e) {
    console.error('Error fetching categories by IDs:', e);
    return [];
  }
};
