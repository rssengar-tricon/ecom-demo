import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import ToastContainer from './ToastContainer';

const ToastContext = createContext();

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const recentToastsRef = useRef(new Map()); // Track recent toasts to prevent duplicates

  const addToast = useCallback((title, message = '', duration = 8000, type = 'success') => {
    // Create a unique key for this toast based on title, message, and type
    const toastKey = `${type}-${title}-${message}`;
    const now = Date.now();

    // Check if we've shown this exact toast recently (within 1 second)
    const lastShown = recentToastsRef.current.get(toastKey);
    if (lastShown && now - lastShown < 1000) {
      console.log('[ToastContext] Duplicate toast prevented:', title);
      return null;
    }

    // Record this toast
    recentToastsRef.current.set(toastKey, now);

    // Clean up old entries (older than 5 seconds)
    recentToastsRef.current.forEach((timestamp, key) => {
      if (now - timestamp > 5000) {
        recentToastsRef.current.delete(key);
      }
    });

    const id = Date.now() + Math.random();
    const newToast = { id, title, message, duration, type };

    setToasts((prevToasts) => [...prevToasts, newToast]);

    return id;
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prevToasts) => prevToasts.filter((toast) => toast.id !== id));
  }, []);

  const showSuccess = useCallback((title, message) => {
    return addToast(title, message, 8000, 'success');
  }, [addToast]);

  const showError = useCallback((title, message) => {
    return addToast(title, message, 8000, 'error');
  }, [addToast]);

  const value = {
    showSuccess,
    showError,
    addToast,
    removeToast,
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </ToastContext.Provider>
  );
};

export default ToastContext;
