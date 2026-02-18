/**
 * Get Authorization header for API calls to ecom-backend-middleware.
 * Uses ping_access_token from localStorage (set after Ping login).
 */

/**
* Commercetools Client Credentials Authentication Service
* Handles token acquisition, storage in localStorage, and auto-refresh
*/

const AUTH_URL = process.env.REACT_APP_PING_AUTH_URL;
// const CLIENT_ID = 'ECOMM-SATGE-APP';
// const CLIENT_SECRET = 'baknid-1goRmy-xaphuz';

/**
* Get Basic Auth header value
*/
const getBasicAuthHeader = () => {
  const { REACT_APP_PING_CLIENT_ID } = process.env;
  const { REACT_APP_PING_CLIENT_SECRET } = process.env;
  const credentials = `${REACT_APP_PING_CLIENT_ID}:${REACT_APP_PING_CLIENT_SECRET}`;
  return `Basic ${btoa(credentials)}`;
};

let cachedToken = null;
let cachedExpiry = null;
/**
* Fetch a new access token from Commercetools
*/
const fetchAccessToken = async () => {
  // If we have a valid token in memory, return it
  if (cachedToken && cachedExpiry && Date.now() < cachedExpiry - 60000) {
    return cachedToken;
  }
  const params = new URLSearchParams();
  const { REACT_APP_PING_SCOPE } = process.env;
  params.append('grant_type', 'client_credentials');
  params.append('scope', REACT_APP_PING_SCOPE);

  try {
    const response = await fetch(AUTH_URL, {
      method: 'POST',
      body: params,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': getBasicAuthHeader()
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Auth failed: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    console.log('Token fetched successfully:', {
      token_type: data.token_type,
      expires_in: data.expires_in,
      scope: data.scope?.substring(0, 100) + '...'
    });
    // Store in-memory
    cachedToken = data.access_token;
    cachedExpiry = Date.now() + (data.expires_in * 1000);
    return cachedToken;
  } catch (error) {
    console.error('Failed to fetch access token:', error);
    throw error;
  }
};

export async function getAuthHeaders() {
  const token = await fetchAccessToken() || localStorage.getItem('ping_access_token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}
