// IMPORTANT: use browser fetch, NOT node-fetch
// import fetch from 'node-fetch'
import { ClientBuilder } from '@commercetools/sdk-client-v2';
import { createApiBuilderFromCtpClient } from '@commercetools/platform-sdk';
import authService from './auth-service';

// API configuration
const API_URL = process.env.REACT_APP_API_URL;
const PROJECT_KEY = process.env.REACT_APP_PROJECT_KEY;

// HTTP middleware options
const httpMiddlewareOptions = {
  host: API_URL,
  // use global window.fetch (available in browser)
  fetch: window.fetch.bind(window),
};

// Create apiRoot - will be initialized with token
let apiRoot = null;

/**
 * Get the current access token for Commercetools API
 * Always use client credentials - Ping tokens don't have required CT scopes
 */
const getAccessTokenForApi = () => {
  // Always use Commercetools client credentials for API calls
  // Ping tokens are only for UI authentication state
  const ctToken = authService.getAccessToken();
  if (ctToken) {
    // console.log('Using Commercetools client credentials token for API calls');
    return ctToken;
  }

  console.warn('No Commercetools token available');
  return null;
};

/**
 * Initialize or reinitialize the API client with the current token
 */
const initializeApiClient = () => {
  const rawToken = getAccessTokenForApi();

  if (!rawToken) {
    console.warn(
      'No access token available (Ping or Client Credentials). API client not initialized.'
    );
    apiRoot = null;
    return null;
  }

  // The SDK expects the full Authorization value, e.g. "Bearer <token>"
  // so we make sure it has the Bearer prefix.
  const token = rawToken.startsWith('Bearer ')
    ? rawToken
    : `Bearer ${rawToken}`;

  const ctpClient = new ClientBuilder()
    .withProjectKey(PROJECT_KEY)
    .withExistingTokenFlow(token, { force: true })
    .withHttpMiddleware(httpMiddlewareOptions)
    .build();

  // Base URL is provided via httpMiddlewareOptions.host
  apiRoot = createApiBuilderFromCtpClient(ctpClient).withProjectKey({
    projectKey: PROJECT_KEY,
  });

  // console.log('API client initialized with token');
  return apiRoot;
};

const initializeAuth = async () => {
  try {
    // console.log('Initializing Commercetools authentication...');
    await authService.authenticate();
    initializeApiClient();
    // console.log('Commercetools authentication complete');
    return true;
  } catch (error) {
    console.error('Failed to initialize Commercetools auth:', error);
    return false;
  }
};

const getApiRoot = () => {
  if (!apiRoot) {
    return initializeApiClient();
  }
  return apiRoot;
};

const setAccessToken = (token) => {
  // token is stored in authService / session; just recreate client
  initializeApiClient();
};

const refreshApiClient = () => {
  initializeApiClient();
};

export {
  apiRoot,
  getApiRoot,
  setAccessToken,
  initializeAuth,
  refreshApiClient,
  getAccessTokenForApi,
  PROJECT_KEY,
  API_URL,
};
