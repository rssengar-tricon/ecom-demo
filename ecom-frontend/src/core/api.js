/**
 * Single API client for ecom-backend. One place for base URL and auth.
 * Uses getAuthHeaders() for every request; same request/response shapes as before.
 */
import { getAuthHeaders } from '../util/apiAuth';

const getBaseUrl = () =>
  process.env.REACT_APP_BACKEND_API_URL ||
  process.env.REACT_APP_PAYMENT_API_URL ||
  'http://localhost:3002';

/**
 * @param {string} path - e.g. '/api/cart' or '/api/orders/123'
 * @param {Record<string, string | string[]>} [searchParams] - optional query params (arrays appended multiple times)
 * @returns {Promise<Response>}
 */
export async function get(path, searchParams = {}) {
  const base = getBaseUrl();
  const url = new URL(path, base);
  Object.entries(searchParams).forEach(([k, v]) => {
    if (v == null || v === '') return;
    const values = Array.isArray(v) ? v : [v];
    values.forEach((val) => url.searchParams.append(k, val));
  });
  const res = await fetch(url.toString(), {
    method: 'GET',
    credentials: 'include',
    headers: await getAuthHeaders(),
  });
  return res;
}

/**
 * @param {string} path
 * @param {object} [body]
 * @returns {Promise<Response>}
 */
export async function post(path, body = undefined) {
  const url = `${getBaseUrl()}${path}`;
  const res = await fetch(url, {
    method: 'POST',
    credentials: 'include',
    headers: await getAuthHeaders(),
    body: body != null ? JSON.stringify(body) : undefined,
  });
  return res;
}

/**
 * @param {string} path
 * @param {object} [body]
 * @returns {Promise<Response>}
 */
export async function put(path, body = undefined) {
  const url = `${getBaseUrl()}${path}`;
  const res = await fetch(url, {
    method: 'PUT',
    credentials: 'include',
    headers: await getAuthHeaders(),
    body: body != null ? JSON.stringify(body) : undefined,
  });
  return res;
}

/**
 * Get base URL for cases where URL is built manually (e.g. many query params).
 */
export function getApiBaseUrl() {
  return getBaseUrl();
}
