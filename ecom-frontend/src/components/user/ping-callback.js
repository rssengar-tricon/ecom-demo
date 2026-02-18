import { useEffect, useState, useContext, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import authService from '../../services/authService';
import AppContext from '../../appContext';
import { resolveCartOnLogin } from '../../util/cartUtil';
import * as api from '../../core/api';
import { CATEGORIES } from '../../constants/api';

const PingCallback = () => {
  const [status, setStatus] = useState('Processing authentication...');
  const navigate = useNavigate();
  const [context, setContext] = useContext(AppContext);
  const hasRun = useRef(false); // Prevent double execution in StrictMode

  useEffect(() => {
    // Prevent double execution
    if (hasRun.current) {
      // console.log('PingCallback: Already processed, skipping...');
      return;
    }
    hasRun.current = true;

    const handleCallback = async () => {
      try {
        const tokenData = await authService.handleCallback();

        if (tokenData.access_token) {
          setStatus('Authentication successful! Redirecting...');

          // Update App Context with login info to refresh UI immediately
          if (setContext) {
            const userInfo = tokenData.userInfo || pingAuthService.getStoredUserInfo();
            setContext(prev => ({
              ...prev,
              loggedIn: true,
              accessToken: tokenData.access_token,
              userInfo: userInfo,
              authType: 'ping'
            }));
          }

          // API client refresh no longer needed - using backend API

          // SINGLE AUTHORITY: Resolve cart on login
          // console.log('PingCallback: Resolving cart...');
          const resolvedCart = await resolveCartOnLogin();

          if (resolvedCart) {
            // console.log('PingCallback: Cart resolved, cart ID:', resolvedCart.id);
            // console.log('PingCallback: Cart has', resolvedCart.lineItems?.length || 0, 'items');

            // Emit cart update to notify other components
            if (setContext) {
              setContext(prev => ({
                ...prev,
                cart: resolvedCart
              }));
            }
          } else {
            // console.log('PingCallback: No existing cart found - cart will be created when user adds items');
          }

          // Small delay to ensure cart is fully synced
          await new Promise(resolve => setTimeout(resolve, 500));

          // Set flag to indicate user just logged in (for checkout retry logic)
          sessionStorage.setItem('justLoggedIn', 'true');

          // ---- REDIRECT LOGIC ----
          const redirectPath = localStorage.getItem('postLoginRedirect');
          // console.log('PingCallback: postLoginRedirect found:', redirectPath);

          if (redirectPath) {
            // console.log('PingCallback: Navigating to:', redirectPath);
            localStorage.removeItem('postLoginRedirect');
            navigate(redirectPath, { replace: true });
          } else {
            // Fetch default event via backend API
            try {
              const categoriesRes = await api.get(CATEGORIES, {
                where: 'parent is not defined',
                limit: '1',
              });

              if (categoriesRes.ok) {
                const catData = await categoriesRes.json();
                const results = catData.results || catData;
                if (results.length > 0) {
                  const defaultEventKey = results[0].key;
                  navigate(`/${defaultEventKey}/checkout`, { replace: true });
                } else {
                  navigate('/undefined/checkout', { replace: true });
                }
              } else {
                navigate('/undefined/checkout', { replace: true });
              }
            } catch (err) {
              console.error('Failed to fetch default event:', err);
              // Final Fallback
              navigate('/undefined/checkout', { replace: true });
            }
          }
          // ---- FIX END ----
        }

      } catch (error) {
        console.error('Ping callback error:', error);
        setStatus(`Authentication failed: ${error.message}`);
      }
    };

    handleCallback();
  }, [navigate]);

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '100vh',
      flexDirection: 'column',
      fontFamily: 'Arial, sans-serif',
      backgroundColor: '#f5f5f5'
    }}>
      <div style={{
        backgroundColor: 'white',
        padding: '2rem',
        borderRadius: '8px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
        textAlign: 'center'
      }}>
        <div style={{ fontSize: '18px', marginBottom: '10px' }}>
          {status}
        </div>
        <div style={{ fontSize: '14px', color: '#666' }}>
          Please wait...
        </div>
      </div>
    </div>
  );
};

export default PingCallback;
