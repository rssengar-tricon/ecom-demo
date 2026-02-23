/**
 * Backend API path constants. Base URL is applied by core/api client.
 * Use these instead of string literals for all backend routes.
 */

// Auth (backend login flow)
export const AUTH_ME = '/api/me';

// Cart
export const CART = '/api/cart';
export const CART_ADD = '/api/cart/add';
export const CART_UPDATE = '/api/cart/update';
export const CART_ACTIONS = '/api/cart/actions';
export const CART_MERGE = '/api/cart/merge';
export const CART_SYNC_PRICES = '/api/cart/sync-prices';
export const CART_SHARED = '/api/cart/shared';
export const CART_SHARED_BY_TOKEN = (token) => `/api/cart/shared/${token}`;
export const CART_CREATE_SHARE_TOKEN = '/api/cart/create-share-token';

// Orders
export const ORDERS = '/api/orders';
export const ORDERS_BY_ID = (id) => `/api/orders/${id}`;
export const PLACE_ORDER_INVOICE = '/api/place-order-invoice';

// Payment
export const CREATE_PAYMENT_INTENT = '/api/create-payment-intent';
export const PAYMENT_CREATE = '/api/payment/create';
export const CHECKOUT_SESSION = (id) => `/api/checkout-session/${id}`;
export const PAYMENT_INTENT = (id) => `/api/payment-intent/${id}`;

// Products
export const PRODUCTS = '/api/products';
export const PRODUCTS_BY_ID = (id) => `/api/products/${id}`;
export const PRODUCTS_KEY = (key) => `/api/products/key/${key}`;
export const PRODUCT_PROJECTIONS = '/api/product-projections';
export const PRODUCT_DISCOUNTS = (id) => `/api/product-discounts/${id}`;

// Categories
export const CATEGORIES = '/api/categories';
export const CATEGORIES_BY_ID = (id) => `/api/categories/id/${id}`;

// Other
export const CUSTOMER_GROUPS = '/api/customer-groups';
export const PROJECT = '/api/project';
export const STORES = '/api/stores';
export const STORES_KEY = (key) => `/api/stores/key/${key}`;
export const TAX_CALCULATE = '/api/tax/calculate';
export const EMAIL_SHARE_BASKET = '/api/email/share-basket';
