import { useContext } from 'react';
import AppContext from '../../appContext';
import authService from '../../auth-service';
import './commercetools-login.css';

/**
 * CommercetoolsLogin component
 * 
 * Note: This app now uses client credentials (machine-to-machine) authentication
 * which is automatically handled on app load. This component is kept for reference
 * and future customer authentication during checkout flow.
 */
const CommercetoolsLogin = () => {
  const [context] = useContext(AppContext);

  // If already authenticated (which should always be true with client credentials)
  if (context.loggedIn) {
    return (
      <div className="login-container">
        <div className="login-card">
          <div className="login-header">
            <h1 className="login-title">Authenticated</h1>
            <p className="login-subtitle">
              You are authenticated with Commercetools using client credentials.
            </p>
          </div>

          <div className="success-message">
            API access is active
          </div>

          <div style={{ marginTop: '20px', color: '#666', fontSize: '14px' }}>
            <p>Token Status: {authService.isTokenValid() ? 'Valid' : 'Expired'}</p>
          </div>
        </div>
      </div>
    );
  }

  // Fallback - shouldn't normally reach here since auth happens on app load
  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <h1 className="login-title">Authentication Required</h1>
          <p className="login-subtitle">
            Please wait while we authenticate with Commercetools...
          </p>
        </div>

        <button
          type="button"
          className="login-button"
          onClick={() => window.location.reload()}
        >
          Retry Authentication
        </button>
      </div>
    </div>
  );
};

export default CommercetoolsLogin;
