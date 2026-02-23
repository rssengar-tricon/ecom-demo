/**
 * E2E helpers and URLs. Backend must run with E2E_AUTH_BYPASS=1 and E2E_TEST_TOKEN set.
 */
import type { Page } from '@playwright/test';

export const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3001';
export const backendUrl = process.env.BACKEND_URL || 'http://localhost:3002';
export const eventKey = process.env.E2E_EVENT_KEY || 'event-sfr-west-2026';

export const testLoginUrl = `${backendUrl}/api/test-login?returnUrl=${encodeURIComponent(`${frontendUrl}/callback`)}`;

export async function loginViaTestBackend(page: Page) {
  await page.goto(testLoginUrl, { waitUntil: 'commit', timeout: 20000 });
  await page.waitForURL((u) => u.origin === new URL(frontendUrl).origin, { timeout: 25000 });
  await page.waitForTimeout(4000);
  if (page.url().includes('/callback')) {
    await page.waitForSelector('text=Authentication successful', { timeout: 15000 }).catch(() => {});
  }
  await page.goto(`${frontendUrl}/${eventKey}`, { waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(1500);
}
