import { expect, test } from '@playwright/test';

const fixtureBase = 'https://media.example.test/release/';
const remote = process.env.NEXT_PUBLIC_MEDIA_PROVIDER === 'remote';

test.use({ reducedMotion: 'reduce' });

async function mockMedia(page, baseURL, fail) {
  const ranges = [];
  await page.route('**/_next/image?*', async route => {
    const source = new URL(route.request().url()).searchParams.get('url');
    if (!source?.startsWith(fixtureBase)) return route.continue();
    if (fail) return route.fulfill({ status: 503 });
    const response = await route.fetch({ url: new URL(source.slice(fixtureBase.length), baseURL).href });
    return route.fulfill({ response });
  });
  await page.route('https://media.example.test/**', async route => {
    const key = route.request().url().slice(fixtureBase.length);
    if (fail) return route.fulfill({ status: 503, headers: { 'access-control-allow-origin': '*' } });
    const response = await route.fetch({ url: new URL(key, baseURL).href });
    if (key.endsWith('.mp4')) ranges.push(response.status());
    return route.fulfill({ response, headers: { ...response.headers(), 'access-control-allow-origin': '*' } });
  });
  return ranges;
}

async function expectImageLoaded(image) {
  await image.scrollIntoViewIfNeeded();
  await expect.poll(() => image.evaluate(element => element.naturalWidth)).toBeGreaterThan(0);
}

async function playAndSeek(video) {
  await video.scrollIntoViewIfNeeded();
  await expect(video).toHaveJSProperty('controls', true);
  await expect(video).toHaveJSProperty('autoplay', false);
  await expect.poll(() => video.evaluate(element => element.readyState)).toBeGreaterThan(0);
  await video.evaluate(element => {
    element.muted = true;
    return element.play();
  });
  await expect.poll(() => video.evaluate(element => element.currentTime)).toBeGreaterThan(0);
  await video.evaluate(element => {
    element.pause();
    element.currentTime = 25;
  });
  await expect.poll(() => video.evaluate(element => !element.seeking && element.currentTime === 25)).toBe(true);
  await video.locator('track').evaluate(track => { track.track.mode = 'hidden'; });
  await expect.poll(() => video.locator('track').evaluate(track => track.readyState)).toBe(2);
}

test('SVMS OS tabs work at desktop and mobile widths', async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const tabs = page.getByRole('tablist', { name: 'SVMS built-in modules' });
    const panel = page.getByRole('tabpanel');
    const preview = page.locator('.svms-window');
    const hrms = tabs.getByRole('tab', { name: 'HRMS', exact: true });
    await expect(hrms).toHaveAttribute('aria-selected', 'true');
    const initial = await preview.boundingBox();
    await hrms.press('Home');
    await expect(tabs.getByRole('tab', { name: 'Overview' })).toBeFocused();

    for (const name of ['Overview', 'HRMS', 'VMS', 'SMS']) {
      const tab = tabs.getByRole('tab', { name, exact: true });
      await tab.click();
      await expect(tab).toHaveAttribute('aria-selected', 'true');
      await expect(panel).toHaveAttribute('aria-labelledby', await tab.getAttribute('id'));
      const bounds = await preview.boundingBox();
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 1);
      if (width >= 768) expect(bounds.height).toBe(initial.height);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test('both Reviews slides load their local kiosk photos', async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/#success-stories');
    const reviews = page.getByRole('region', { name: 'Reviews' });
    const photos = [
      ['cbtc-reception-kiosk.png', /visitor check-in tablet kiosk at Canberra Business/],
      ['snowturf-segueit-kiosk.png', /wall-mounted SegueVisit visitor and staff check-in kiosk/i],
    ];
    for (const [index, [file, alt]] of photos.entries()) {
      if (index) await reviews.getByRole('button', { name: 'Next review' }).click();
      const image = reviews.getByRole('img', { name: alt });
      await expectImageLoaded(image);
      const source = await image.evaluate(element => new URL(element.currentSrc).searchParams.get('url'));
      expect(source).toBe('/reviews/' + file);
      const bounds = await image.boundingBox();
      expect(bounds.width / bounds.height).toBeCloseTo(4 / 3, 2);
    }
    await reviews.getByRole('button', { name: 'Previous review' }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test('homepage media loads at mobile and desktop widths and the walkthrough plays and seeks', async ({ page, baseURL }) => {
  const ranges = remote ? await mockMedia(page, baseURL, false) : [];
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const response = await page.goto('/');
    const hardware = page.getByRole('img', { name: /reception tablet paired with a compact thermal label printer/i });
    const video = page.locator('main video');
    await expectImageLoaded(hardware);
    const source = await hardware.evaluate(image => new URL(image.currentSrc).searchParams.get('url'));
    expect(source).toBe((remote ? fixtureBase : '/') + 'images/kiosk-hardware.jpg');
    await expect(video).toHaveAttribute('poster', (remote ? fixtureBase : '/') + 'images/hero-reception.jpg');

    for (const element of [hardware, video]) {
      const bounds = await element.boundingBox();
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 1);
    }
    const videoBounds = await video.boundingBox();
    expect(videoBounds.width / videoBounds.height).toBeCloseTo(16 / 9, 1);

    if (remote) expect(response.headers()['content-security-policy']).toContain("media-src 'self' https://media.example.test");
    await playAndSeek(video);
  }
  if (remote) expect(ranges).toContain(206);
});

test('remote image, poster and video failures recover with bundled files', async ({ page, baseURL }) => {
  test.skip(!remote, 'Requires the remote fixture build.');
  await mockMedia(page, baseURL, true);
  await page.goto('/');
  const hardware = page.getByRole('img', { name: /reception tablet paired with a compact thermal label printer/i });
  await hardware.scrollIntoViewIfNeeded();
  await expect(hardware).toHaveAttribute('src', /url=%2Fimages%2Fkiosk-hardware\.jpg/);
  await expectImageLoaded(hardware);
  const video = page.locator('main video');
  await expect(video).toHaveAttribute('src', '/video/seguevisit-walkthrough.mp4');
  await expect(video).toHaveAttribute('poster', '/images/hero-reception.jpg');
  await playAndSeek(video);
});

test('optimizer rejects unrelated origins and media paths', async ({ request }) => {
  for (const url of [
    'https://unapproved.example.test/release/images/hero-reception.jpg',
    'https://media.example.test/outside/images/hero-reception.jpg',
    'https://media.example.test/release/images/hero-reception.jpg?unexpected=1',
  ]) {
    const response = await request.get('/_next/image', { params: { url, w: 384, q: 75 } });
    expect(response.status()).toBe(400);
  }
});
