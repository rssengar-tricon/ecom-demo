/**
 * Commercetools Client Credentials Authentication Service
 * Handles token acquisition, storage in localStorage, and auto-refresh
 */

const AUTH_URL = 'https://auth.eu-central-1.aws.commercetools.com/oauth/token';
const CLIENT_ID = 'O9RkVW31sUsquQvjTwOZfAx7';
const CLIENT_SECRET = 'dSL6mG-l0pWgsLclpQeyEpuI6qVcSa7x';

// localStorage keys
const TOKEN_KEY = 'ct_access_token';
const TOKEN_EXPIRY_KEY = 'ct_token_expiry';
const TOKEN_TYPE_KEY = 'ct_token_type';

// Refresh token 5 minutes before expiry
const REFRESH_BUFFER_SECONDS = 300;

let refreshTimeout = null;

/**
 * Get Basic Auth header value
 */
const getBasicAuthHeader = () => {
  const { REACT_APP_CLIENT_ID } = process.env;
  const { REACT_APP_CLIENT_SECRET } = process.env;
  const credentials = `${REACT_APP_CLIENT_ID}:${REACT_APP_CLIENT_SECRET}`;
  return `Basic ${btoa(credentials)}`;
};

/**
 * Fetch a new access token from Commercetools
 */
const fetchAccessToken = async () => {
  try {
    const response = await fetch(AUTH_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': getBasicAuthHeader()
      },
      body: 'grant_type=client_credentials'
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Auth failed: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    /*
    console.log('Token fetched successfully:', {
      token_type: data.token_type,
      expires_in: data.expires_in,
      scope: data.scope?.substring(0, 100) + '...'
    });
    */

    return data;
  } catch (error) {
    console.error('Failed to fetch access token:', error);
    throw error;
  }
};

/**
 * Store token data in localStorage
 */
const storeToken = (tokenData) => {
  const expiryTime = Date.now() + (tokenData.expires_in * 1000);

  localStorage.setItem(TOKEN_KEY, tokenData.access_token);
  localStorage.setItem(TOKEN_EXPIRY_KEY, expiryTime.toString());
  localStorage.setItem(TOKEN_TYPE_KEY, tokenData.token_type);

  // console.log('Token stored in localStorage, expires at:', new Date(expiryTime).toISOString());
};

/**
 * Get stored token from localStorage
 */
const getStoredToken = () => {
  const token = localStorage.getItem(TOKEN_KEY);
  const expiry = localStorage.getItem(TOKEN_EXPIRY_KEY);
  const tokenType = localStorage.getItem(TOKEN_TYPE_KEY);

  if (!token || !expiry) {
    return null;
  }

  return {
    access_token: token,
    expiry: parseInt(expiry, 10),
    token_type: tokenType || 'Bearer'
  };
};

/**
 * Check if stored token is valid (exists and not expired)
 */
const isTokenValid = () => {
  const tokenData = getStoredToken();
  if (!tokenData) {
    return false;
  }

  // Check if token will expire within the buffer period
  const now = Date.now();
  const bufferMs = REFRESH_BUFFER_SECONDS * 1000;

  return tokenData.expiry > (now + bufferMs);
};

/**
 * Clear stored token data
 */
const clearToken = () => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(TOKEN_EXPIRY_KEY);
  localStorage.removeItem(TOKEN_TYPE_KEY);

  if (refreshTimeout) {
    clearTimeout(refreshTimeout);
    refreshTimeout = null;
  }

  // console.log('Token cleared from localStorage');
};

/**
 * Schedule token refresh before expiry
 */
const scheduleTokenRefresh = (expiresIn) => {
  // Clear any existing refresh timeout
  if (refreshTimeout) {
    clearTimeout(refreshTimeout);
  }

  // Schedule refresh 5 minutes before expiry
  const refreshIn = (expiresIn - REFRESH_BUFFER_SECONDS) * 1000;

  if (refreshIn > 0) {
    // console.log(`Token refresh scheduled in ${Math.round(refreshIn / 1000 / 60)} minutes`);

    refreshTimeout = setTimeout(async () => {
      // console.log('Auto-refreshing token...');
      try {
        await authenticate();
      } catch (error) {
        console.error('Auto-refresh failed:', error);
      }
    }, refreshIn);
  }
};

/**
 * Main authentication function
 * Fetches token if needed, stores it, and schedules refresh
 */
const authenticate = async () => {
  // Check if we have a valid token
  if (isTokenValid()) {
    const tokenData = getStoredToken();
    const remainingSeconds = Math.round((tokenData.expiry - Date.now()) / 1000);
    // console.log('Using existing valid token, expires in', Math.round(remainingSeconds / 60), 'minutes');

    // Schedule refresh for existing token
    scheduleTokenRefresh(remainingSeconds);

    return tokenData.access_token;
  }

  // Fetch new token
  // console.log('Fetching new access token...');
  const tokenData = await fetchAccessToken();

  // Store token
  storeToken(tokenData);

  // Schedule refresh
  scheduleTokenRefresh(tokenData.expires_in);

  return tokenData.access_token;
};

/**
 * Get the current access token (returns null if not authenticated)
 */
const getAccessToken = () => {
  const tokenData = getStoredToken();
  return tokenData?.access_token || null;
};

/**
 * Get the authorization header value
 */
const getAuthHeader = () => {
  const tokenData = getStoredToken();
  if (!tokenData) {
    return null;
  }
  return `${tokenData.token_type} ${tokenData.access_token}`;
};

const authService = {
  authenticate,
  getAccessToken,
  getAuthHeader,
  getStoredToken,
  isTokenValid,
  clearToken,
  fetchAccessToken
};

export default authService;