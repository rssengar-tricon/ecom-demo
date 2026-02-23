/**
 * Route config. Same paths and components as before; no behavior change.
 * Pages imported from feature entry points where available.
 */
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/shared/ProtectedRoute';
import NotFound from './components/shared/NotFound';

import { PingCallback, AccountPage } from './features/auth';
import { SharedBasketPage } from './features/shared-basket';
import { HomePage } from './features/product';
import { CartPage } from './features/cart';
import { CheckoutPage, InvoiceConfirmationPage } from './features/checkout';
import { OrderPage } from './features/order';

import PaymentCancel from './components/payment/payment-cancel';
import EventPrivacyPolicyPage from './components/privacy/EventPrivacyPolicyPage';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/ping-callback" element={<PingCallback />} />
      <Route path="/callback" element={<PingCallback />} />

      <Route path="/shared-basket/:shareToken" element={<SharedBasketPage />} />

      <Route path="/:eventKey/cart" element={<CartPage />} />
      <Route path="/:eventKey/checkout" element={
        <ProtectedRoute>
          <CheckoutPage />
        </ProtectedRoute>
      } />
      <Route path="/:eventKey/invoice-confirmation" element={<InvoiceConfirmationPage />} />
      <Route path="/:eventKey/payment-cancel" element={<PaymentCancel />} />
      <Route path="/:eventKey/account" element={<AccountPage />} />
      <Route path="/:eventKey/order" element={
        <ProtectedRoute>
          <OrderPage />
        </ProtectedRoute>
      } />

      <Route path="/cart" element={<NotFound />} />
      <Route path="/checkout" element={<NotFound />} />
      <Route path="/account" element={<NotFound />} />
      <Route path="/order" element={<NotFound />} />
      <Route path="/store" element={<NotFound />} />

      <Route path="/:eventKey/event-privacy-policy" element={<EventPrivacyPolicyPage />} />

      <Route path="/:eventKey" element={<HomePage />} />

      <Route path="/" element={<Navigate to="/event-sfr-west-2026" replace />} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
