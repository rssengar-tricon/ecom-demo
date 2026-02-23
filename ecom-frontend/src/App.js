import './App.css';
import Loader from './components/shared/Loader';
import { useState, useEffect } from 'react';
import { EventProvider } from './context/EventContext';
import { ToastProvider } from './components/shared/ToastContext';
import AppContext from './appContext.js';
import { initializeAuth, refreshApiClient } from './commercetools';
import { BrowserRouter } from 'react-router-dom';
import AppLayout from './AppLayout';
import AppRoutes from './routes';

function App() {
  const [isAuthenticating, setIsAuthenticating] = useState(true);
  const [authError, setAuthError] = useState(null);

  const [context, setContext] = useState(() => {
    const storedCurrency = sessionStorage.getItem('currency');
    const storedCountry = sessionStorage.getItem('country');
    // Check both sessionStorage and localStorage for ping credentials (token or backend-login user info)
    const pingToken = sessionStorage.getItem('ping_access_token') || localStorage.getItem('ping_access_token');
    const pingUserStr = sessionStorage.getItem('ping_user_info') || localStorage.getItem('ping_user_info');
    const pingEmail = localStorage.getItem('ping_email');
    const isLoggedIn = !!pingToken || !!pingUserStr || !!pingEmail;

    const defaultContext = {
      currency: storedCurrency || 'USD',
      country: storedCountry || 'US',
      channelId: sessionStorage.getItem('channelId'),
      channelName: sessionStorage.getItem('channelName'),
      storeKey: sessionStorage.getItem('storeKey'),
      storeName: sessionStorage.getItem('storeName'),
      customerGroupId: sessionStorage.getItem('customerGroupId'),
      customerGroupName: sessionStorage.getItem('customerGroupName'),
      loggedIn: isLoggedIn,
      authType: isLoggedIn ? 'ping' : null,
      accessToken: pingToken || null,
      userInfo: pingUserStr ? JSON.parse(pingUserStr) : null,
      locale: sessionStorage.getItem('locale') || 'en-US'
    };

    if (!storedCurrency) {
      sessionStorage.setItem('currency', defaultContext.currency);
    }
    if (!storedCountry) {
      sessionStorage.setItem('country', defaultContext.country);
    }

    return defaultContext;
  });

  useEffect(() => {
    const initAuth = async () => {
      try {
        // Clear any stale errors from previous sessions
        sessionStorage.removeItem('error');

        setIsAuthenticating(true);
        setAuthError(null);
        const success = await initializeAuth();
        if (!success) {
          setAuthError('Failed to authenticate with Commercetools');
        }
        refreshApiClient();
      } catch (error) {
        console.error('Authentication error:', error);
        setAuthError(error.message || 'Authentication failed');
      } finally {
        setIsAuthenticating(false);
      }
    };

    initAuth();

    const pingToken = sessionStorage.getItem('ping_access_token') || localStorage.getItem('ping_access_token');
    if (!pingToken) {
      sessionStorage.setItem('cartResolved', 'true');
      // console.log('Guest user: cart operations unlocked');
    }
  }, []);

  if (isAuthenticating) {
    return <Loader text="Authenticating with Commercetools..." />;
  }

  if (authError) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        flexDirection: 'column',
        fontFamily: 'system-ui, -apple-system, sans-serif'
      }}>
        <div style={{
          backgroundColor: '#fee',
          border: '1px solid #fcc',
          borderRadius: '8px',
          padding: '20px 40px',
          textAlign: 'center'
        }}>
          <h2 style={{ color: '#c00', margin: '0 0 10px 0' }}>Authentication Error</h2>
          <p style={{ color: '#666', margin: '0 0 20px 0' }}>{authError}</p>
          <button
            onClick={() => window.location.reload()}
            style={{
              backgroundColor: '#3498db',
              color: 'white',
              border: 'none',
              padding: '10px 20px',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <AppContext.Provider value={[context, setContext]}>
      <EventProvider>
        <ToastProvider>
          <BrowserRouter>
            <AppLayout>
              <AppRoutes />
            </AppLayout>
          </BrowserRouter>
        </ToastProvider>
      </EventProvider>
    </AppContext.Provider>
  );
}

export default App;