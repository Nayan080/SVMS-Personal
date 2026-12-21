import { expect, test } from '@playwright/test';
import { localAdminURL } from '../../playwright.config.ts';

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
