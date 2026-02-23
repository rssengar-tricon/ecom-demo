import { useEffect, useState, useContext, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import authService from '../../services/authService';
import AppContext from '../../appContext';
import { resolveCartOnLogin } from '../../util/cartUtil';
import * as api from '../../core/api';
import { AUTH_ME, CATEGORIES } from '../../constants/api';

/**
 * Post-login callback. Used when user returns from backend after login (backend sets auth_token cookie, redirects here).
 * Calls GET /api/me (with credentials), sets context and sessionStorage, resolves cart, then redirects.
 */
const PingCallback = () => {
  const [status, setStatus] = useState('Processing authentication...');
  const navigate = useNavigate();
  const [context, setContext] = useContext(AppContext);
  const hasRun = useRef(false);

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;

    const handlePostLogin = async () => {
      try {
        const meRes = await api.get(AUTH_ME);
        if (!meRes.ok) {
          setStatus('Not authenticated. Redirecting...');
          setTimeout(() => navigate('/', { replace: true }), 1500);
          return;
        }

        const meData = await meRes.json();
        const user = meData?.data?.user;
        if (!user?.email) {
          setStatus('Invalid user data. Redirecting...');
          setTimeout(() => navigate('/', { replace: true }), 1500);
          return;
        }

        setStatus('Authentication successful! Redirecting...');

        const userInfo = {
          email: user.email,
          name: user.name,
          given_name: user.name?.split(' ')[0],
          family_name: user.name?.split(' ').slice(1).join(' ') || '',
        };
        sessionStorage.setItem('ping_user_info', JSON.stringify(userInfo));
        sessionStorage.setItem('ping_email', userInfo.email);
        localStorage.setItem('ping_user_info', JSON.stringify(userInfo));
        localStorage.setItem('ping_email', userInfo.email);

        if (setContext) {
          setContext(prev => ({
            ...prev,
            loggedIn: true,
            userInfo,
            authType: 'ping',
          }));
        }

        const resolvedCart = await resolveCartOnLogin();
        if (resolvedCart && setContext) {
          setContext(prev => ({ ...prev, cart: resolvedCart }));
        }

        sessionStorage.setItem('justLoggedIn', 'true');
        await new Promise(resolve => setTimeout(resolve, 500));

        const redirectPath = localStorage.getItem('postLoginRedirect');
        if (redirectPath) {
          localStorage.removeItem('postLoginRedirect');
          navigate(redirectPath, { replace: true });
          return;
        }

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
              navigate(`/${defaultEventKey}`, { replace: true });
              return;
            }
          }
        } catch (err) {
          console.error('Failed to fetch default event:', err);
        }
        navigate('/', { replace: true });
      } catch (error) {
        console.error('Post-login callback error:', error);
        setStatus(`Authentication failed: ${error.message}`);
      }
    };

    handlePostLogin();
  }, [navigate, setContext]);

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
