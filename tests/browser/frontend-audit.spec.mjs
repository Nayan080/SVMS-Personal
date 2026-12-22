import { expect, test } from '@playwright/test';
import { configuredAdminURL, localAdminURL } from '../../playwright.config.ts';

test('keyboard users can bypass the public navigation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/pricing');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to main content' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();
});

for (const path of ['/admin', '/segueit-admin-org']) {
  test(`unconfigured development Admin route fails closed at ${path}`, async ({ page }) => {
    const response = await page.goto(localAdminURL + path);
    expect(response.status()).toBe(404);
    expect(response.headers()['cache-control']).toMatch(/no-store/);
    await expect(page.getByRole('navigation', { name: 'CMS navigation' })).toHaveCount(0);
  });
}

test('the retired Admin alias returns HTTP 404 with authentication enabled', async ({ page, request }) => {
  const admin = await request.get(configuredAdminURL + '/admin', { maxRedirects: 0 });
  expect(admin.status()).toBe(307);
  const retired = await page.goto(configuredAdminURL + '/segueit-admin-org');
  expect(retired.status()).toBe(404);
  await expect(page.getByRole('navigation', { name: 'CMS navigation' })).toHaveCount(0);
});