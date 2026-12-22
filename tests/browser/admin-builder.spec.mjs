import { expect, test } from '@playwright/test';

const origin = process.env.SVMS_ADMIN_TEST_ORIGIN;
const email = process.env.ADMIN_LOCAL_PUBLISHER_EMAIL;
const password = process.env.ADMIN_LOCAL_PUBLISHER_PASSWORD;

test('undo restores the inspector heading and canvas text', async ({ page }) => {
  test.skip(!origin || !email || !password, 'Requires a running Docker-local Admin test server and publisher credentials.');
  await page.goto(new URL('/admin/login', origin).href);
  await page.getByLabel('Work email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('navigation', { name: 'CMS navigation' })).toBeVisible();
  await page.getByRole('link', { name: /Page Builder/ }).click();

  const heading = page.getByRole('textbox', { name: 'Heading', exact: true });
  await expect(heading).toBeVisible();
  const original = await heading.inputValue();
  const replacement = original + ' — QA edit';
  const canvas = page.getByRole('textbox', { name: 'Canvas heading' });
  await heading.fill(replacement);
  await expect(canvas.filter({ hasText: replacement })).toBeVisible();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(heading).toHaveValue(original);
  await expect(canvas.filter({ hasText: replacement })).toHaveCount(0);
});
