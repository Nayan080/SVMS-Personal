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

test('a failed admin save preserves the draft and announces the error inside the dialog', async ({ page }) => {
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
  await page.goto(localAdminURL + '/admin#bookings');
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
