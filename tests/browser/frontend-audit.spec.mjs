import { expect, test } from '@playwright/test';

test('keyboard users can bypass the public navigation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/pricing');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to main content' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();
});

test('a failed admin save preserves the draft and announces the error inside the dialog', async ({ page }) => {
  const workspaceUrl = process.env.SVMS_BROWSER_WORKSPACE_URL;
  test.skip(!workspaceUrl, 'Run this browser-only workspace regression against next dev.');
  await page.addInitScript(() => {
    const setItem = Storage.prototype.setItem;
    window.blockWorkspaceWrite = true;
    Storage.prototype.setItem = function (key, value) {
      if (window.blockWorkspaceWrite && key === 'seguevisit-marketing-cms-v1') {
        throw new DOMException('Storage full', 'QuotaExceededError');
      }
      setItem.call(this, key, value);
    };
  });
  await page.goto(new URL('/segueit-admin-org#bookings', workspaceUrl).href);
  await page.getByRole('button', { name: 'Add Lead', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Add lead' });
  await dialog.getByLabel('Name', { exact: true }).fill('QA Contact');
  await dialog.getByLabel('Email', { exact: true }).fill('qa@example.test');
  await dialog.getByRole('button', { name: 'Save lead' }).click();
  await expect(dialog.getByRole('status')).toHaveText(/Unable to save/);
  await expect(dialog.getByLabel('Name', { exact: true })).toHaveValue('QA Contact');
  await page.evaluate(() => { window.blockWorkspaceWrite = false; });
  await dialog.getByRole('button', { name: 'Save lead' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'QA Contact' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'QA Contact' })).toBeVisible();
});

test('the production build closes unconfigured admin routes and their API', async ({ request }) => {
  for (const path of ['/admin', '/segueit-admin-org', '/api/admin/workspace']) {
    const response = await request.get(path);
    expect(response.status()).toBe(404);
  }
});
