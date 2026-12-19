import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });

test('preview pages and assets advertise noindex and omit sitemap URLs', async ({ page, request }) => {
  const response = await page.goto('/');
  expect(response?.headers()['x-robots-tag']).toBe('noindex, nofollow');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  const robots = await request.get('/robots.txt');
  expect(await robots.text()).not.toContain('Sitemap:');
  const sitemap = await request.get('/sitemap.xml');
  expect(await sitemap.text()).not.toContain('<loc>');
  const guide = await request.head('/guides/web-portal-user-guide.pdf');
  expect(guide.headers()['x-robots-tag']).toBe('noindex, nofollow');
});

test('FAQ bulk actions only affect answers in the current filter', async ({ page }) => {
  await page.goto('/faq');
  await page.getByRole('button', { name: 'Admin (9)', exact: true }).click();
  await page.getByRole('button', { name: 'Expand all', exact: true }).click();
  await expect(page.locator('main button[aria-expanded=true]')).toHaveCount(9);

  await page.getByRole('button', { name: 'Tablet-Reception App (4)', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Expand all', exact: true })).toBeVisible();
  await expect(page.locator('main button[aria-expanded=true]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Expand all', exact: true }).click();
  await page.getByRole('button', { name: 'Collapse all', exact: true }).click();
  await page.getByRole('button', { name: 'Admin (9)', exact: true }).click();
  await expect(page.locator('main button[aria-expanded=true]')).toHaveCount(9);
});

test('visitor badge takes focus, keeps keyboard focus inside, and returns focus on Escape', async ({ page }) => {
  await page.goto('/');
  const kiosk = page.locator('#kiosk-demo');
  await kiosk.getByRole('button', { name: /fill sample input/i }).click();
  await kiosk.getByRole('button', { name: /submit check-in/i }).click();
  await kiosk.getByRole('button', { name: 'Accept', exact: true }).click();
  const opener = kiosk.getByRole('button', { name: 'View QR Badge' });
  await opener.click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Close badge preview' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Print Badge' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test('staff attendance resumes the correct employee session and reset clears it', async ({ page }) => {
  await page.goto('/');
  const kiosk = page.locator('#kiosk-demo');
  await kiosk.getByRole('button', { name: 'Staff Attendance', exact: true }).click();
  const employee = kiosk.getByLabel('Employee ID or registered email');
  const verify = kiosk.getByRole('button', { name: 'Verify Profile' });
  const punchIn = kiosk.getByRole('button', { name: 'Punch In', exact: true });
  const breakStart = kiosk.getByRole('button', { name: 'Break Start' });
  await employee.fill('EMP-101');
  await verify.click();
  await punchIn.click();
  await expect(breakStart).toBeEnabled();

  await employee.fill('EMP-202');
  await verify.click();
  await expect(punchIn).toBeEnabled();
  await expect(breakStart).toBeDisabled();

  await employee.fill('emp-101');
  await verify.click();
  await expect(punchIn).toBeDisabled();
  await expect(breakStart).toBeEnabled();

  await kiosk.getByRole('button', { name: 'Reset', exact: true }).click();
  await kiosk.getByRole('button', { name: 'Staff Attendance', exact: true }).click();
  await employee.fill('EMP-101');
  await verify.click();
  await expect(punchIn).toBeEnabled();
  await expect(breakStart).toBeDisabled();
});

test('hero glow responds to motion preference without changing CTA interaction', async ({ page }) => {
  await page.goto('/');
  const glow = page.locator('.glow-cursor');
  await expect(glow).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(glow).toBeVisible();
  await expect(glow).toHaveCSS('pointer-events', 'none');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(glow).toHaveCount(0);
});

test('route entrance animates across navigation and respects reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    new MutationObserver((entries) => {
      for (const { target } of entries) {
        if (target instanceof HTMLElement && target.matches('main[data-animated-content]') && target.style.transform) {
          target.dataset.animationObserved = 'true';
        }
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['style'] });
  });

  await page.goto('/#how-it-works');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  const main = page.locator('main[data-animated-content]');
  await expect(main).toHaveAttribute('data-animation-observed', 'true');
  const pricing = page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Pricing', exact: true });
  await pricing.click();
  await expect(page).toHaveURL(/\/pricing$/);
  await expect(main).toHaveAttribute('data-animation-observed', 'true');
  await expect(main).toHaveCSS('transform', 'none');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/demo');
  await expect(main).toHaveCSS('opacity', '1');
  await expect(main).toHaveCSS('transform', 'none');
  await expect(main).not.toHaveAttribute('data-animation-observed', 'true');
});
