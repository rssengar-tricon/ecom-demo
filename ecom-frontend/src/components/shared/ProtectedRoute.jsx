import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import authService from '../../services/authService';
import Loader from './Loader';
import { useToast } from './ToastContext';

/**
 * ProtectedRoute Component
 * Wraps routes that require authentication.
 * Redirects unauthenticated users to login and preserves the intended destination.
 */
const ProtectedRoute = ({ children }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const { showError } = useToast();
    const [isChecking, setIsChecking] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    useEffect(() => {
        const checkAuth = async () => {
            const authenticated = authService.isAuthenticated();

            if (!authenticated) {
                // Store the current path for post-login redirect
                sessionStorage.setItem('postLoginRedirect', location.pathname);

                // Redirect to login
                try {
                    const loginUrl = await authService.getLoginUrl();
                    window.location.href = loginUrl;
                } catch (error) {
                    console.error('Failed to get login URL:', error);
                    showError('Authentication service unavailable. Please try again later.');
                    navigate('/');
                }
            } else {
                setIsAuthenticated(true);
            }

            setIsChecking(false);
        };

        checkAuth();
    }, [location.pathname, navigate]);

    // Show loader while checking authentication
    if (isChecking) {
        return <Loader text="Verifying authentication..." />;
    }

    // Render children only if authenticated
    return isAuthenticated ? children : null;
};

export default ProtectedRoute;
