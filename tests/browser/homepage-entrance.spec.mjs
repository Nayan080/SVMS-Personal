import { expect, test } from '@playwright/test';

const intro = 'SegueVisit introduction';
const headline = 'Visitor Management & Staff Attendance. Simplified.';
const logo = '[data-entrance-logo-target]';
const stage = (page, value) => page.locator(`[data-entrance-stage="${value}"][open]`);

const viewports = [[1440, 900], [1024, 768], [768, 900], [390, 700], [320, 640]];
const configurations = viewports.flatMap(([width, height]) =>
  ['light', 'dark'].map((theme) => [width, height, theme])
);

for (const [width, height, theme] of configurations) {
  test(`intro settles into the existing header at ${width}px in ${theme} mode`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript((value) => localStorage.setItem('seguevisit-theme', value), theme);
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(stage(page, 'drawing')).toBeVisible({ timeout: 8000 });
    const source = page.locator('.home-entrance-logo-source');
    await expect(source.locator('svg.seguev-mark')).toBeVisible();
    expect(await page.locator('html').getAttribute('data-theme')).toBe(theme === 'dark' ? 'dark' : null);
    const sourceBox = await source.boundingBox();
    expect(sourceBox.width).toBeLessThanOrEqual(width * 0.78 + 1);
    expect(Math.abs(sourceBox.x + sourceBox.width / 2 - width / 2)).toBeLessThan(4);
    const original = await page.locator(logo).boundingBox();
    const destination = page.locator('.home-entrance-logo-destination');
    await expect(destination).toBeVisible();
    const landing = await destination.evaluate((element) => ({
      x: parseFloat(element.style.left),
      y: parseFloat(element.style.top),
    }));
    expect(Math.abs(landing.x - original.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(landing.y - original.y)).toBeLessThanOrEqual(1);
    await expect(page.getByRole('dialog', { name: intro })).toHaveCount(0, { timeout: 8000 });
    const settled = await page.locator(logo).boundingBox();
    expect(Math.abs(settled.x - original.x)).toBeLessThan(1);
    expect(Math.abs(settled.y - original.y)).toBeLessThan(1);
    await expect(page.getByRole('heading', { name: headline })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ask SegueAI' })).toBeVisible();
    await expect(page.locator('html')).not.toHaveAttribute('data-home-entrance', /.+/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    const hero = page.locator('main section').first();
    const demo = hero.getByRole('link', { name: 'Book a Demo' });
    await expect(demo).toHaveAttribute('href', '/demo');
    await expect(demo).toBeInViewport();
    const headerDemo = page.locator('#site-header').getByRole('link', { name: 'Book a Demo' });
    await expect(headerDemo).toBeInViewport({ ratio: 1 });
    await expect(headerDemo).toHaveAttribute('href', '/demo');
    await expect(hero.getByRole('link', { name: 'Explore How It Works' })).toHaveAttribute('href', '#kiosk-demo');
  });
}

test('skip and Escape restore keyboard focus and scrolling, then chat works', async ({ page }) => {
  await page.route('**/api/ai/chat', (route) => route.fulfill({ json: {
    status: 'unavailable', maxMessageLength: 2000, maxHistory: 12, maxBodyBytes: 32768,
  } }));
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('button', { name: 'Skip introduction' })).toBeFocused({ timeout: 8000 });
  await page.keyboard.press('Enter');
  const hero = page.getByRole('heading', { name: headline });
  await expect(hero).toBeFocused();
  await expect(page.locator('html')).not.toHaveCSS('overflow-y', 'hidden');
  await page.mouse.wheel(0, 550);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  await page.getByRole('button', { name: 'Ask SegueAI' }).click();
  await expect(page.getByRole('dialog', { name: 'Ask SegueAI' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('dialog', { name: intro })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(hero).toBeFocused();
  await expect(page.locator('html')).not.toHaveCSS('overflow-y', 'hidden');
});

test('refresh during the intro clears the overlay and keeps the homepage usable', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(stage(page, 'drawing')).toBeVisible();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).not.toHaveAttribute('data-home-entrance', /.+/);
  await expect(page.getByRole('dialog', { name: intro })).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveCSS('overflow-y', 'hidden');
  await page.locator('#site-header').getByRole('link', { name: 'Book a Demo' }).click();
  await expect(page).toHaveURL(/\/demo$/);
});

test('refresh preserves the homepage scroll position without replaying the intro', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Skip introduction' }).click();
  await page.evaluate(() => window.scrollTo({ top: 950, behavior: 'instant' }));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(900);
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(900);
  await expect(page.locator('html')).not.toHaveAttribute('data-home-entrance', /.+/);
  await expect(page.getByRole('dialog', { name: intro })).toHaveCount(0);
});

test('direct anchors, client navigation, and reduced motion bypass the intro', async ({ page }) => {
  await page.goto('/#how-it-works');
  await expect(page.getByRole('heading', { name: headline })).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-home-entrance', /.+/);
  await page.goto('/pricing');
  const header = page.locator('#site-header');
  await header.getByRole('link', { name: 'SegueVisit', exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: headline })).toBeVisible();
  await expect(page.getByRole('dialog', { name: intro })).toHaveCount(0);
  await header.getByRole('link', { name: 'FAQ & Guides', exact: true }).click();
  await expect(page).toHaveURL(/\/faq$/);
  await expect(page.getByRole('heading', { name: /frequently asked questions/i }).first()).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: headline })).toBeVisible();
  await expect(page.locator('html')).not.toHaveAttribute('data-home-entrance', /.+/);
});

test('viewport changes dismiss safely and mobile controls remain usable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('dialog', { name: intro })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 640 });
  await expect(page.getByRole('dialog', { name: intro })).toHaveCount(0);
  const menu = page.getByRole('button', { name: 'Toggle navigation menu' });
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('link', { name: 'Pricing' }).focus();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toBeFocused();
  await expect(page.locator('#site-header').getByRole('link', { name: 'Book a Demo' })).toBeVisible();
  await menu.press('Enter');
  const themeSwitch = page.getByRole('switch', { name: 'Toggle theme' });
  await themeSwitch.press('Space');
  await expect(themeSwitch).toHaveAttribute('aria-checked', 'true');
  await page.locator('#site-header').getByRole('link', { name: 'Pricing', exact: true }).click();
  await expect(page).toHaveURL(/\/pricing$/);
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
});

test('simulator and demo navigation remain usable after dismissing the entrance', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Skip introduction' }).click();
  await page.getByRole('link', { name: 'Explore How It Works' }).click();
  await page.getByRole('button', { name: 'Staff Attendance', exact: true }).click();
  await page.getByRole('textbox', { name: 'Employee ID or registered email' }).fill('SYNTHETIC-01');
  await page.getByRole('button', { name: 'Verify Profile' }).click();
  await page.getByRole('button', { name: 'Punch In', exact: true }).click();
  await expect(page.getByText('Punch In recorded for SYNTHETIC-01.')).toBeVisible();
  await page.locator('#site-header').getByRole('link', { name: 'Book a Demo', exact: true }).click();
  await expect(page).toHaveURL(/\/demo$/);
  await expect(page.getByLabel('Full name')).toBeVisible();
});

test('important homepage content is visible with scripting disabled', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  try {
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.getByRole('heading', { name: headline })).toBeVisible();
    await expect(page.locator(logo)).toBeVisible();
    await expect(page.getByRole('dialog', { name: intro })).toHaveCount(0);
  } finally {
    await context.close();
  }
});

test('the bootstrap uncovers the page when hydration scripts fail', async ({ page }) => {
  await page.route('**/_next/static/chunks/**', (route) =>
    route.request().resourceType() === 'script' ? route.abort() : route.continue());
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveAttribute('data-home-entrance', 'idle');
  await expect(page.locator('html')).not.toHaveAttribute('data-home-entrance', /.+/, { timeout: 8000 });
  await expect(page.getByRole('heading', { name: headline })).toBeVisible();
});


for (const path of ['/admin', '/segueit-admin-org']) {
  test(`homepage entrance and public chrome stay off ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('html')).not.toHaveAttribute('data-home-entrance', /.+/);
    await expect(page.locator('[data-home-intro-mount], #site-header, .site-particles, .glow-cursor')).toHaveCount(0);
  });
}
