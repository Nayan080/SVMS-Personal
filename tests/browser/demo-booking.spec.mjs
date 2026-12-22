import { expect, test } from '@playwright/test';

const configured = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim());
const script = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

async function expectUnobstructed(control) {
  await control.scrollIntoViewIfNeeded();
  await expect.poll(() => control.evaluate(el => {
    const rect = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2));
  })).toBe(true);
}

for (const width of [375, 768, 1280, 1440]) {
  test('demo links are unobstructed at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: width === 375 ? 812 : 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const path of ['/', '/pricing', '/faq', '/demo']) {
      await page.goto(path);
      const nav = page.locator('#site-header').getByRole('link', { name: 'Book a Demo', exact: true });
      await expect(nav).toHaveAttribute('href', '/demo');
      await expectUnobstructed(nav);
      if (path === '/pricing') {
        const quote = page.getByRole('link', { name: 'Request Custom Quote' });
        await expect(quote).toHaveAttribute('href', '/demo');
        await expectUnobstructed(quote);
      }
      await nav.click();
      await expect(page).toHaveURL(/\/demo$/);
    }
    await page.goto('/');
    const hero = page.locator('.home-hero-actions a[href="/demo"]');
    await expectUnobstructed(hero);
    await hero.click();
    await expect(page).toHaveURL(/\/demo$/);
  });
}

for (const [width, height] of [[375, 812], [1440, 900]]) {
  for (const path of ['/', '/demo']) {
    test('demo form validation and request at ' + width + 'px on ' + path, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      let attempts = 0;
      await page.route(script, route => {
        if (++attempts === 1) return route.abort();
        return route.fulfill({
          contentType: 'application/javascript',
          body: 'window.turnstile = { render(el, options) { options.callback("fixture-token"); return "fixture-widget"; }, remove() {} };',
        });
      });

      let posts = 0;
      await page.route('**/api/leads', async route => {
        posts++;
        expect(route.request().method()).toBe('POST');
        expect(route.request().postDataJSON()).toMatchObject({
          fullName: 'Jordan Example', workEmail: 'jordan@example.test', sourcePage: path, turnstileToken: 'fixture-token',
        });
        await route.fulfill({ status: 201, json: { ok: true, forwarded: true } });
      });

      await page.goto(path);
      const submit = page.getByRole('button', { name: path === '/' ? 'Request Demo' : 'Book a Demo', exact: true });
      const form = page.locator('form').filter({ has: submit });
      const name = form.locator('[name="fullName"]');
      const email = form.locator('[name="workEmail"]');
      await expect(form.getByText(configured ? /could not complete/ : /Online verification is unavailable/)).toBeVisible();
      await expectUnobstructed(submit);
      await submit.click();
      await expect(name).toBeFocused();
      await expect(name).toHaveAccessibleDescription('Enter your full name.');
      await expect(email).toHaveAccessibleDescription('Enter a valid work email.');

      await name.fill('Jordan Example');
      await email.fill('jordan@example.test');
      await submit.click();
      await expect(form.getByRole('alert')).toContainText('Complete security verification');
      expect(posts).toBe(0);

      if (!configured) {
        await expect(form.getByRole('link', { name: 'Email a demo request instead' })).toHaveAttribute('href', /^mailto:/);
        return;
      }
      await form.getByRole('button', { name: 'Retry verification' }).click();
      await expect(form.getByText('Security verification complete.')).toBeVisible();
      const request = page.waitForRequest(r => r.url().endsWith('/api/leads') && r.method() === 'POST');
      await submit.click();
      await request;
      await expect(form.getByText('Thanks, we received your submission.', { exact: false })).toBeVisible();
      expect(posts).toBe(1);
    });
  }
}
