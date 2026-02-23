E2E tests for persistent cart and auth (Playwright).

Prerequisites:
- Frontend running (e.g. npm start in ecom-frontend, port 3001)
- Backend running with E2E auth bypass:
  E2E_AUTH_BYPASS=1 E2E_TEST_TOKEN=your-secret E2E_TEST_USER_EMAIL=e2e@test.example npm run dev
  (in ecom-backend)

Install and run:
  cd e2e && npm install && npm test

With custom URLs:
  FRONTEND_URL=http://localhost:3001 BACKEND_URL=http://localhost:3002 npm test

Scenarios covered:
1. Backend login + cookie: test-login redirect, then user sees Welcome (logged in).
2. Cross-device: two browser contexts, same user; cart visible in second after login.
3. Cart persists after logout/login: add item, logout (confirm), login again, cart still has items.
4. Empty basket on checkout: open checkout with empty cart → toast "Your basket has changed" and redirect to cart.
5. Merge on login: guest adds item, then login → cart shows item.
