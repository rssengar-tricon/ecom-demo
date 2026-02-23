/**
 * Cart API: get, update, add, merge (backend-only).
 * Uses core API client for all HTTP.
 */
import * as api from '../core/api';
import { CART, CART_MERGE, CART_ACTIONS, CART_ADD } from '../constants/api';
import { emitCartUpdate } from './cartEvents';
import { getAnonymousId } from './anonymousId';

let isResolving = false;

export const getCart = async () => {
  const cartId = sessionStorage.getItem('cartId') || localStorage.getItem('cartId');

  try {
    const params = cartId ? { cartId } : {};
    const res = await api.get(CART, params);

    if (res.status === 404) {
      sessionStorage.removeItem('cartId');
      localStorage.removeItem('cartId');
      return null;
    }

    if (!res.ok) {
      throw new Error(`Failed to fetch cart: ${res.status}`);
    }

    const cart = await res.json();

    if (cart && cart.id) {
      sessionStorage.setItem('cartId', cart.id);
      localStorage.setItem('cartId', cart.id);
    }

    return cart;
  } catch (e) {
    console.error('Error fetching cart from backend:', e);
    return null;
  }
};

export const resolveCartOnLogin = async () => {
  if (isResolving) return null;
  isResolving = true;

  try {
    let customerEmail = null;
    const pingUserStr = sessionStorage.getItem('ping_user_info') || localStorage.getItem('ping_user_info');
    if (pingUserStr) {
      try {
        customerEmail = JSON.parse(pingUserStr).email;
      } catch (e) {
        console.warn('Failed to parse user info:', e);
      }
    }
    if (!customerEmail) customerEmail = localStorage.getItem('ping_email');

    if (!customerEmail) {
      console.warn('Cannot resolve cart: no email');
      sessionStorage.setItem('cartResolved', 'true');
      return null;
    }

    const anonymousCartId = getAnonymousId();

    const res = await api.post(CART_MERGE, {
      customerEmail,
      customerId: 'unknown',
      anonymousCartId,
    });

    if (!res.ok) {
      console.warn('Backend merge returned:', res.status);
      sessionStorage.setItem('cartResolved', 'true');
      return null;
    }

    const mergedCart = await res.json();
    if (mergedCart && mergedCart.id) {
      sessionStorage.setItem('cartId', mergedCart.id);
      localStorage.setItem('cartId', mergedCart.id);
      emitCartUpdate(mergedCart);
    }
    sessionStorage.setItem('cartResolved', 'true');
    return mergedCart || null;
  } catch (error) {
    console.error('Error resolving cart on login:', error);
    sessionStorage.setItem('cartResolved', 'true');
    return null;
  } finally {
    isResolving = false;
  }
};

export const mergeAnonymousCart = async () => {
  return await resolveCartOnLogin();
};

export const updateCart = async (actions, existingCart = null) => {
  if (!Array.isArray(actions)) {
    actions = [actions];
  }

  let cart = existingCart || await getCart();
  if (!cart) return null;

  const isItemModification = actions.some((a) =>
    ['addLineItem', 'removeLineItem', 'changeLineItemQuantity'].includes(a.action)
  );

  if (isItemModification && cart.discountCodes && cart.discountCodes.length > 0) {
    const removeDiscountActions = cart.discountCodes
      .filter((dc) => dc.discountCode && dc.discountCode.id)
      .map((dc) => ({
        action: 'removeDiscountCode',
        discountCode: { typeId: 'discount-code', id: dc.discountCode.id },
      }));
    actions = [...actions, ...removeDiscountActions];
  }

  try {
    const res = await api.post(CART_ACTIONS, {
      cartId: cart.id,
      version: cart.version,
      actions,
    });

    if (!res.ok) {
      if (res.status === 409) {
        console.warn('Version conflict in updateCart, refetching and retrying...');
        const latestCart = await getCart();
        if (!latestCart) return null;

        const retryRes = await api.post(CART_ACTIONS, {
          cartId: latestCart.id,
          version: latestCart.version,
          actions,
        });
        if (retryRes.ok) {
          const updatedCart = await retryRes.json();
          emitCartUpdate(updatedCart);
          return updatedCart;
        }
      }
      throw new Error(`Failed to update cart: ${res.status}`);
    }

    const updatedCart = await res.json();
    emitCartUpdate(updatedCart);
    return updatedCart;
  } catch (e) {
    const isDiscountError = actions.some(
      (action) =>
        action.action === 'addDiscountCode' || action.action === 'removeDiscountCode'
    );
    if (isDiscountError) {
      throw e;
    }
    console.error('Error updating cart:', e);
    return cart;
  }
};

export const addItemsToCart = async (items) => {
  if (!Array.isArray(items) || items.length === 0) {
    return null;
  }

  const cartId = sessionStorage.getItem('cartId') || localStorage.getItem('cartId');
  const currency = sessionStorage.getItem('currency') || 'USD';
  const country = sessionStorage.getItem('country');

  const formattedItems = items.map((item) => ({
    productId: item.productId,
    variantId: item.variantId,
    quantity: item.quantity || 1,
    custom: item.custom,
    externalPrice: item.externalPrice,
    currency: item.currency || currency,
  }));

  try {
    const res = await api.post(CART_ADD, {
      cartId,
      items: formattedItems,
      currency,
      country,
      anonymousId: getAnonymousId(),
    });

    if (!res.ok) throw new Error(`Failed to add items: ${res.status}`);

    const updatedCart = await res.json();
    if (updatedCart && updatedCart.id) {
      sessionStorage.setItem('cartId', updatedCart.id);
      localStorage.setItem('cartId', updatedCart.id);
      emitCartUpdate(updatedCart);
    }
    return updatedCart;
  } catch (error) {
    console.error('Error adding items to cart:', error);
    return null;
  }
};

export const addToCart = async (productId, variantId, custom, quantity = 1, externalPrice) => {
  return await addItemsToCart([
    {
      productId,
      variantId,
      custom,
      quantity,
      externalPrice,
    },
  ]);
};
