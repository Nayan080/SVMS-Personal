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

for (const theme of ['light', 'dark']) {
  test('FAQ question hover remains readable in ' + theme + ' mode', async ({ page }) => {
    await page.addInitScript(value => localStorage.setItem('seguevisit-theme', value), theme);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/faq');
    const question = page.locator('button.faq-question').first();
    await question.hover();
    const expected = theme === 'dark'
      ? ['rgb(28, 26, 27)', 'rgb(247, 248, 250)']
      : ['rgb(247, 248, 250)', 'rgb(10, 10, 12)'];
    const colors = () => question.evaluate(button => [
      getComputedStyle(button).backgroundColor,
      getComputedStyle(button.querySelector('span')).color,
    ]);
    await expect.poll(colors).toEqual(expected);

    const luminance = color => color.match(/\d+/g).map(Number)
      .map(channel => channel / 255)
      .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
      .reduce((total, value, index) => total + value * [0.2126, 0.7152, 0.0722][index], 0);
    const [lighter, darker] = (await colors()).map(luminance).sort((a, b) => b - a);
    expect((lighter + 0.05) / (darker + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
}
