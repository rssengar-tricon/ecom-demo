/**
 * Share basket modal state and submit handler.
 * Same API calls and payloads as previous inline logic.
 */
import { useState, useCallback } from 'react';
import * as api from '../../core/api';
import { CART_CREATE_SHARE_TOKEN, EMAIL_SHARE_BASKET } from '../../constants/api';
import { SHARE_ERROR_MESSAGES } from '../../constants/shareBasketConstants';

/**
 * @param {Object} options
 * @param {Object|null} options.cart - Current cart
 * @param {Function} options.showError - Toast showError
 */
export function useCartPageShare({ cart, showError }) {
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  const openShareModal = useCallback(() => setIsShareModalOpen(true), []);
  const closeShareModal = useCallback(() => setIsShareModalOpen(false), []);

  const handleShareSubmit = useCallback(
    async (shareData) => {
      try {
        if (!cart || !cart.id) {
          throw new Error('No active cart to share');
        }

        let senderName = 'Someone';
        let senderEmail = 'shared-basket@informa.com';
        const pingUserStr = sessionStorage.getItem('ping_user_info') || localStorage.getItem('ping_user_info');
        if (pingUserStr) {
          try {
            const userInfo = JSON.parse(pingUserStr);
            senderName =
              `${userInfo.given_name || ''} ${userInfo.family_name || ''}`.trim() ||
              userInfo.name ||
              'Someone';
            senderEmail = userInfo.email || senderEmail;
          } catch (e) {
            console.warn('Failed to parse user info:', e);
          }
        }

        const tokenResponse = await api.post(CART_CREATE_SHARE_TOKEN, {
          cartId: cart.id,
          senderEmail,
          senderName,
        });

        if (!tokenResponse.ok) {
          const errorData = await tokenResponse.json();
          throw new Error(errorData.error || 'Failed to create share link');
        }

        const { shareUrl } = await tokenResponse.json();
        const recipientFirstName = shareData.recipient.firstName;

        const emailResponse = await api.post(EMAIL_SHARE_BASKET, {
          senderName,
          recipientEmail: shareData.recipient.email,
          recipientName: recipientFirstName,
          message: shareData.message || '',
          shareUrl,
        });

        if (!emailResponse.ok) {
          const errorData = await emailResponse.json();
          throw new Error(errorData.error || 'Failed to send email');
        }

        setIsShareModalOpen(false);
      } catch (error) {
        console.error('Error sharing basket:', error);
        if (error.message.includes('Failed to create share link')) {
          showError(SHARE_ERROR_MESSAGES.CREATE_LINK_FAILED);
        } else if (error.message.includes('Failed to send email')) {
          showError(SHARE_ERROR_MESSAGES.SEND_EMAIL_FAILED);
        } else if (error.message.includes('No active cart')) {
          showError(SHARE_ERROR_MESSAGES.NO_CART);
        } else {
          showError(SHARE_ERROR_MESSAGES.GENERIC_ERROR);
        }
        throw error;
      }
    },
    [cart, showError]
  );

  const handleShareError = useCallback((error) => {
    console.error('Share error:', error);
  }, []);

  return {
    isShareModalOpen,
    openShareModal,
    closeShareModal,
    handleShareSubmit,
    handleShareError,
  };
}
