import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const routes = ['/', '/pricing', '/demo', '/faq', '/privacy-policy', '/terms-and-conditions'];
const adminOrigin = process.env.SVMS_ADMIN_TEST_ORIGIN;
const email = process.env.ADMIN_LOCAL_PUBLISHER_EMAIL;
const password = process.env.ADMIN_LOCAL_PUBLISHER_PASSWORD;

async function expectAccessible(page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) }))).toEqual([]);
}

for (const viewport of [{ width: 375, height: 812 }, { width: 1440, height: 900 }]) {
  for (const theme of ['light', 'dark']) {
    test.describe(viewport.width + 'px ' + theme, () => {
      test.use({ viewport, reducedMotion: 'reduce' });
      test.beforeEach(async ({ page }) => {
        await page.addInitScript(value => localStorage.setItem('seguevisit-theme', value), theme);
      });

      for (const path of routes) {
        test(path + ' meets axe WCAG 2.1 AA checks', async ({ page }) => {
          await page.goto(path);
          await expect(page.locator('#main-content')).toBeVisible();
          await page.evaluate(() => document.fonts.ready);
          await expectAccessible(page);
        });
      }

      test('authenticated Builder meets axe WCAG 2.1 AA checks', async ({ page }) => {
        test.skip(!adminOrigin || !email || !password, 'Requires a running Docker-local Admin and publisher credentials.');
        await page.goto(new URL('/admin/login', adminOrigin).href);
        await page.getByLabel('Work email').fill(email);
        await page.getByLabel('Password').fill(password);
        await page.getByRole('button', { name: 'Sign in', exact: true }).click();
        await expect(page.getByRole('heading', { name: 'Overview', exact: true })).toBeVisible();
        if (viewport.width < 1024) await page.getByRole('button', { name: 'Open navigation' }).click();
        await page.getByRole('link', { name: /Page Builder/ }).click();
        await expect(page.getByRole('textbox', { name: 'Canvas body' }).first()).toBeVisible();
        await expectAccessible(page);
      });
    });
  }
}
