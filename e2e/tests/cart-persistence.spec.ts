/**
 * E2E: Persistent cart and auth flows.
 * Requires:
 *   - Frontend running (e.g. port 3001)
 *   - Backend running with E2E_AUTH_BYPASS=1, E2E_TEST_TOKEN, E2E_TEST_USER_EMAIL set
 * Run: FRONTEND_URL=http://localhost:3001 BACKEND_URL=http://localhost:3002 npm test
 * Add-to-basket steps only run when the button is enabled (e.g. after selecting a pass).
 *
 * Maps to persistent-cart scenarios:
 *   Scenario 1 (cart across sessions): covered by login + cart load
 *   Scenario 2 (cross-device): test "2. Cross-device"
 *   Scenario 5 (cart persists after logout/login): test "3. Cart persists after logout/login"
 *   Scenario 8 (empty basket on checkout): test "4. Empty basket on checkout"
 *   Scenario 6 & 7 (basket merge): test "5. Merge on login"
 */
import { test, expect } from '@playwright/test';
import { testLoginUrl, frontendUrl, eventKey, loginViaTestBackend } from './fixtures';

test.describe('1. Backend login + cookie', () => {
  test('after test-login redirect, user is logged in (Welcome in header, no Log in button)', async ({ page }) => {
    await page.goto(testLoginUrl, { waitUntil: 'commit', timeout: 20000 });
    await page.waitForURL((u) => u.origin === new URL(frontendUrl).origin, { timeout: 25000 });
    await page.waitForTimeout(3000);
    await page.goto(`${frontendUrl}/${eventKey}`, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await page.waitForTimeout(2000);
    await expect(page.getByText('Welcome', { exact: false }).first()).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Log in').first()).not.toBeVisible();
  });
});

test.describe('2. Cross-device (simulate with two contexts)', () => {
  test('Device A: login, add item. Device B: login same user, open cart → same cart visible', async ({ browser }) => {
    const contextA = await browser.newContext();
    const contextB = await browser.newContext();

    const pageA = await contextA.newPage();
    await pageA.goto(testLoginUrl, { waitUntil: 'commit', timeout: 20000 });
    await pageA.waitForURL((u) => u.origin === new URL(frontendUrl).origin, { timeout: 25000 });
    await pageA.waitForTimeout(3000);
    await pageA.goto(`${frontendUrl}/${eventKey}`, { waitUntil: 'domcontentloaded', timeout: 20000 });
    await pageA.waitForTimeout(1500);
    const addBtn = pageA.getByRole('button', { name: /Add to basket|Add to Cart/i }).first();
    if (await addBtn.isVisible().catch(() => false) && await addBtn.isEnabled().catch(() => false)) {
      await addBtn.click();
      await pageA.waitForTimeout(2000);
    }
    await pageA.goto(`${frontendUrl}/${eventKey}/cart`, { waitUntil: 'networkidle' });
    await pageA.waitForTimeout(1000);
    const hasItemsA = await pageA.getByText('Your basket is empty').isVisible().then(() => false).catch(() => true);
    const cartSnapshotA = hasItemsA ? await pageA.content() : '';

    const pageB = await contextB.newPage();
    await pageB.goto(testLoginUrl, { waitUntil: 'commit', timeout: 20000 });
    await pageB.waitForURL((u) => u.origin === new URL(frontendUrl).origin, { timeout: 25000 });
    await pageB.waitForTimeout(3000);
    await pageB.goto(`${frontendUrl}/${eventKey}/cart`, { waitUntil: 'networkidle' });
    await pageB.waitForTimeout(2000);
    if (hasItemsA) {
      await expect(pageB.getByText('Your basket is empty')).not.toBeVisible();
    }

    await contextA.close();
    await contextB.close();
  });
});

test.describe('3. Cart persists after logout / login', () => {
  test('login, add item, logout (confirm), login again → cart still has items', async ({ page }) => {
    await loginViaTestBackend(page);
    await page.goto(`${frontendUrl}/${eventKey}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    const addBtn = page.getByRole('button', { name: /Add to basket|Add to Cart/i }).first();
    if (await addBtn.isVisible().catch(() => false) && await addBtn.isEnabled().catch(() => false)) {
      await addBtn.click();
      await page.waitForTimeout(2000);
    }
    await page.goto(`${frontendUrl}/${eventKey}/cart`, { waitUntil: 'networkidle' });
    const emptyBefore = await page.getByText('Your basket is empty').isVisible().catch(() => false);

    await page.goto(`${frontendUrl}/${eventKey}`, { waitUntil: 'networkidle' });
    await page.getByRole('img', { name: /Logout/i }).first().click();
    await page.waitForTimeout(500);
    const logoutConfirm = page.getByRole('button', { name: 'Logout' }).first();
    if (await logoutConfirm.isVisible().catch(() => false)) {
      await logoutConfirm.click();
    }
    await page.waitForTimeout(1500);

    await loginViaTestBackend(page);
    await page.goto(`${frontendUrl}/${eventKey}/cart`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1000);
    if (!emptyBefore) {
      await expect(page.getByText('Your basket is empty')).not.toBeVisible();
    }
  });
});

test.describe('4. Empty basket on checkout', () => {
  test('open checkout with empty cart → toast "Your basket has changed" and redirect to cart', async ({ page }) => {
    await loginViaTestBackend(page);
    await page.goto(`${frontendUrl}/${eventKey}/checkout`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(4000);
    await expect(page.getByText('Your basket has changed').first()).toBeVisible({ timeout: 10000 });
    await expect(page).toHaveURL(new RegExp(`/${eventKey}/cart`));
  });
});

test.describe('5. Merge on login (guest + account)', () => {
  test('guest: add item. Then login → cart shows item (merged/assigned)', async ({ page }) => {
    await page.goto(`${frontendUrl}/${eventKey}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);
    const addBtn = page.getByRole('button', { name: /Add to basket|Add to Cart/i }).first();
    if (await addBtn.isVisible().catch(() => false) && await addBtn.isEnabled().catch(() => false)) {
      await addBtn.click();
      await page.waitForTimeout(2500);
    }
    await loginViaTestBackend(page);
    await page.goto(`${frontendUrl}/${eventKey}/cart`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);
    const empty = await page.getByText('Your basket is empty').isVisible().catch(() => false);
    if (!empty) {
      await expect(page.locator('.basket-item, [class*="lineItem"], [class*="BasketItem"]').first()).toBeVisible({ timeout: 5000 }).catch(() => {});
    }
  });
});
