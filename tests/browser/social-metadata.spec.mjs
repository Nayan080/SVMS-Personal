import { expect, test } from '@playwright/test';

test.use({ userAgent: 'facebookexternalhit/1.1' });

const routes = {
  '/': 'home',
  '/demo': 'demo',
  '/pricing': 'pricing',
  '/faq': 'faq',
  '/privacy-policy': 'privacy',
  '/terms-and-conditions': 'terms',
};

test('social crawler receives distinct titles, descriptions, URLs and downloadable preview cards', async ({ page, request }) => {
  const titles = new Set();
  const descriptions = new Set();
  await page.route('**/*', route => route.request().resourceType() === 'document' ? route.continue() : route.abort());
  for (const [path, card] of Object.entries(routes)) {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    const meta = name => page.locator('head meta[property="og:' + name + '"]').first();
    const title = await meta('title').getAttribute('content');
    const description = await meta('description').getAttribute('content');
    expect(title).toBeTruthy();
    expect(description).toBeTruthy();
    titles.add(title);
    descriptions.add(description);
    expect(new URL(await meta('url').getAttribute('content')).pathname).toBe(path);

    const images = await page.locator('meta[property="og:image"]').evaluateAll(tags => tags.map(tag => tag.content));
    const fallback = images.find(url => new URL(url).pathname === '/images/social/' + card + '.png');
    expect(fallback).toBeTruthy();
    const image = await request.get(new URL(fallback).pathname);
    expect(image.ok()).toBe(true);
    expect(image.headers()['content-type']).toContain('image/png');
    const bytes = await image.body();
    expect([bytes.readUInt32BE(16), bytes.readUInt32BE(20)]).toEqual([1200, 630]);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
  }
  expect(titles.size).toBe(Object.keys(routes).length);
  expect(descriptions.size).toBe(Object.keys(routes).length);
});

test('llms.txt and sitemap are served as discovery files', async ({ request }) => {
  const llms = await request.get('/llms.txt');
  expect(llms.ok()).toBe(true);
  expect(await llms.text()).toMatch(/^# SegueVisit/);
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.ok()).toBe(true);
  expect(await sitemap.text()).toContain('<urlset');
});
