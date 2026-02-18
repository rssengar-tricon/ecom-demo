/**
 * Cart eligibility helpers (invoice payment, card failure fallback).
 * Pure logic; no API calls.
 */
import { INVOICE_FALLBACK_DECLINE_CODES, INVOICE_FALLBACK_ERROR_CODES } from '../constants/payment-constants';

/**
 * Check if invoice payment is available based on category configuration.
 */
export const isInvoicePaymentAvailable = (cart, eventConfig) => {
  if (!cart || !cart.totalPrice) return false;

  if (eventConfig.paymentMethodsConfig !== 'card-and-invoice') {
    return false;
  }

  const thresholdCentAmount = eventConfig.invoiceMinThreshold?.centAmount || 0;

  let cartTotalCentAmount;
  if (typeof cart.totalPrice === 'object' && cart.totalPrice.centAmount !== undefined) {
    cartTotalCentAmount = cart.totalPrice.centAmount;
  } else if (typeof cart.totalPrice === 'number') {
    cartTotalCentAmount = cart.totalPrice;
  } else {
    return false;
  }
  if (typeof cartTotalCentAmount !== 'number' || isNaN(cartTotalCentAmount)) {
    return false;
  }
  if (cartTotalCentAmount <= thresholdCentAmount) {
    return false;
  }

  const cutoffDays = eventConfig.invoiceCutoffDays || 0;
  if (cutoffDays > 0 && eventConfig.startDate) {
    const eventDate = new Date(eventConfig.startDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    eventDate.setHours(0, 0, 0, 0);

    const msPerDay = 1000 * 60 * 60 * 24;
    const daysUntilEvent = Math.floor((eventDate - today) / msPerDay);

    if (daysUntilEvent <= cutoffDays) {
      return false;
    }
  }

  return true;
};

export const isCardPaymentFailureEligibleForInvoice = (errorCode, declineCode) => {
  const errorCodeMatch = INVOICE_FALLBACK_ERROR_CODES.includes(errorCode);
  const declineCodeMatch = INVOICE_FALLBACK_DECLINE_CODES.includes(declineCode);
  return errorCodeMatch || declineCodeMatch;
};
