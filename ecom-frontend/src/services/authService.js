import pingConfig from '../ping-config';
import { jwtDecode } from 'jwt-decode';
import { getAuthHeaders } from '../util/apiAuth';
import * as api from '../core/api';
import { CART } from '../constants/api';

// Utilities for PKCE
function generateCodeVerifier() {
  const array = new Uint32Array(56 / 2);
  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(array);
    return Array.from(array, dec => ('0' + dec.toString(16)).substr(-2)).join('');
  } else {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  }
}

class AuthService {
  constructor() {
    this.codeVerifier = null;
  }

  /**
   * Generates PING Identity Login URL with PKCE
   */
  async getLoginUrl() {
    try {
      this.codeVerifier = generateCodeVerifier();
      // Store verifier for callback
      sessionStorage.setItem('ping_code_verifier', this.codeVerifier);

      const authParams = new URLSearchParams({
        client_id: pingConfig.clientId,
        response_type: 'code',
        scope: pingConfig.scopes, // Adjust scope as needed
        redirect_uri: pingConfig.redirectUri,
        prompt: 'login'
      });

      return `${pingConfig.authorizationEndpoint}?${authParams.toString()}`;
    } catch (error) {
      throw new Error(`Failed to generate auth URL: ${error.message}`);
    }
  }

  /**
   * Handles the OAuth callback, exchanges code for token
   */
  async handleCallback() {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    const error = urlParams.get('error');
    const errorDescription = urlParams.get('error_description');

    if (error) throw new Error(errorDescription || error);
    if (!code) throw new Error('No authorization code received');

    try {
      const tokenData = await this.exchangeCodeForToken(code);

      // Cleanup
      sessionStorage.removeItem('ping_code_verifier');

      // Store Session Data
      this._storeSession(tokenData);

      return tokenData;
    } catch (error) {
      sessionStorage.removeItem('ping_code_verifier');
      throw error;
    }
  }

  /**
   * Exchanges authorization code for access token
   */
  async exchangeCodeForToken(code) {
    const tokenParams = new URLSearchParams({
      grant_type: 'authorization_code',
      code: code,
      redirect_uri: pingConfig.redirectUri,
    });

    const response = await fetch(pingConfig.tokenEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': 'Basic RUNPTU0tU0FUR0UtQVBQOmJha25pZC0xZ29SbXkteGFwaHV6' // Consider moving to env/config
      },
      body: tokenParams.toString()
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Token exchange failed: ${errorText}`);
    }

    return await response.json();
  }

  /**
   * Introspects the token (Optional based on Ping config)
   */
  async introspectToken(token) {
    const introspectParams = new URLSearchParams({
      token: token,
      client_id: pingConfig.clientId,
      client_secret: pingConfig.clientSecret
    });

    const response = await fetch(pingConfig.introspectEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: introspectParams.toString()
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Token introspection failed: ${errorText}`);
    }

    return await response.json();
  }

  /**
   * Checks if User is Authenticated
   */
  isAuthenticated() {
    const token = localStorage.getItem('ping_access_token');
    if (!token) return false;

    const expiresAt = localStorage.getItem('ping_expires_at');
    if (expiresAt && new Date().getTime() > parseInt(expiresAt)) {
      this.clearSession();
      return false;
    }
    return true;
  }

  /**
   * Gets User Info from Local Storage or returns null
   */
  async getUserInfo() {
    if (!this.isAuthenticated()) return null;

    // Return stored info if available
    const storedInfo = localStorage.getItem('ping_user_info');
    if (storedInfo) return JSON.parse(storedInfo);

    // Fallback: minimal info from email
    const email = localStorage.getItem('ping_email');
    if (email) return { email };

    return null;
  }

  /**
   * Internal: Stores session data
   */
  _storeSession(tokenData) {
    localStorage.setItem('ping_access_token', tokenData.access_token);
    localStorage.setItem('ping_token_type', tokenData.token_type);
    localStorage.setItem('ping_scope', tokenData.scope);
    localStorage.setItem('ping_expires_in', tokenData.expires_in.toString());

    const expiresAt = new Date().getTime() + (tokenData.expires_in * 1000);
    localStorage.setItem('ping_expires_at', expiresAt.toString());

    try {
      const decodedToken = jwtDecode(tokenData.access_token);
      const userInfo = {
        email: decodedToken.email,
        given_name: decodedToken.given_name,
        family_name: decodedToken.family_name,
        name: decodedToken.name || `${decodedToken.given_name} ${decodedToken.family_name}`,
        exp: decodedToken.exp,
        iat: decodedToken.iat,
        user_profile_id: decodedToken.sub
      };

      localStorage.setItem('ping_user_info', JSON.stringify(userInfo));
      localStorage.setItem('ping_email', userInfo.email);
      // Helper specific items
      localStorage.setItem('ping_given_name', userInfo.given_name);
      localStorage.setItem('ping_family_name', userInfo.family_name);

      // Mutate tokenData to include userInfo for immediate return
      tokenData.userInfo = userInfo;
    } catch (e) {
      console.error('Error decoding JWT', e);
    }
  }

  /**
   * Logout Logic
   * Checks for active cart before clearing session.
   * Returns object indicating if confirmation is needed.
   */
  async logout() {
    const localCartId = localStorage.getItem('cartId');
    const sessionCartId = sessionStorage.getItem('cartId');
    const cartId = localCartId || sessionCartId;

    if (cartId) {
      try {
        const res = await api.get(CART, { cartId });

        if (res.ok) {
          const cart = await res.json();
          // Only require confirmation if cart has items
          if (cart.lineItems && cart.lineItems.length > 0) {
            return { needsConfirmation: true, hasActiveCart: true };
          }
        }
      } catch (error) {
        // If cart fetch fails (e.g. 404), treat as no active cart
        console.warn('Failed to check cart on logout, proceeding with direct logout', error);
      }
    }

    // No active cart with items, proceed to logout immediately
    this.clearSession();
    return { needsConfirmation: false, hasActiveCart: false };
  }

  /**
   * Confirm Logout (Force clear session)
   */
  async confirmLogout() {
    this.clearSession();
    return true;
  }

  /**
   * Clears all auth data from storage and resets cart state
   * This prevents cart duplication when the same user logs out and back in
   */
  clearSession() {
    // Clear Ping authentication data
    Object.keys(localStorage).forEach(key => {
      if (key.startsWith('ping_')) {
        localStorage.removeItem(key);
      }
    });
    sessionStorage.removeItem('ping_code_verifier');

    // Clear cart data on logout to prevent cart persistence across user sessions
    localStorage.removeItem('cartId');
    sessionStorage.removeItem('cartId');
    sessionStorage.removeItem('cartResolved');

    // CRITICAL: Clear anonymous cart ID cookie to prevent the same cart from being
    // found twice (once by customerEmail, once by anonymousId) during login merge,
    // which causes cart item quantities to double
    document.cookie = 'anonymousCartId=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Lax';

    // Clear any post-login redirects

    localStorage.removeItem('postLoginRedirect');
  }

  // Getters for legacy compatibility or direct access
  getStoredUserInfo() {
    const stored = localStorage.getItem('ping_user_info');
    return stored ? JSON.parse(stored) : null;
  }
}

export default new AuthService();
