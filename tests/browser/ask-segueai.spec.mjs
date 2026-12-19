import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });

const health = { status: 'ready', maxMessageLength: 2000, maxHistory: 12, maxBodyBytes: 32768 };
const stream = (...frames) => ({
  contentType: 'application/x-ndjson',
  body: frames.map((frame) => JSON.stringify(frame)).join('\n') + '\n',
});

test('opens globally, sends a chip, sanitizes replies and preserves chat across navigation', async ({ page }) => {
  let posts = 0;
  await page.route('**/api/ai/chat', async (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: health });
    posts++;
    expect(route.request().postDataJSON().messages).toEqual([{ role: 'user', content: 'What is SegueVisit?' }]);
    return route.fulfill(stream(
      { text: '**SegueVisit** helps manage visits. ' },
      { text: '[View pricing](/pricing) [Unsafe](javascript:alert%281%29) [External](https://example.com) <img src="https://example.com/img">' },
      { done: true },
    ));
  });
  await page.goto('/');
  const launcher = page.getByRole('button', { name: 'Ask SegueAI' });
  await launcher.click();
  const dialog = page.getByRole('dialog', { name: 'Ask SegueAI' });
  await expect(dialog.getByText(/Welcome to SegueVisit/)).toBeVisible();
  await expect(dialog.getByText('Awaiting connection')).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Send message' })).toBeDisabled();
  await dialog.getByRole('button', { name: 'What is SegueVisit?' }).click();
  await expect(dialog.getByText('Online', { exact: true })).toBeVisible();
  await expect(dialog.getByRole('link', { name: 'Unsafe' })).toHaveCount(0);
  await expect(dialog.getByRole('link', { name: 'External' })).toHaveCount(0);
  await expect(dialog.locator('img')).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'What is SegueVisit?' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(launcher).toBeFocused();
  await launcher.click();
  await dialog.getByRole('link', { name: 'View pricing' }).click();
  await expect(page).toHaveURL(/\/pricing$/);
  await launcher.click();
  await expect(dialog.getByText('helps manage visits.', { exact: false })).toBeVisible();
  await page.reload();
  await launcher.click();
  await expect(dialog.getByRole('button', { name: 'What is SegueVisit?' })).toBeVisible();
  await expect(dialog.getByText('helps manage visits.', { exact: false })).toHaveCount(0);
  expect(posts).toBe(1);
});

test('handles loading, duplicate submit, stop, retry, and reset during a pending request', async ({ page }) => {
  let posts = 0;
  let release;
  const delayed = new Promise((resolve) => { release = resolve; });
  await page.route('**/api/ai/chat', async (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: health });
    posts++;
    if (posts === 1 || posts === 4) {
      await delayed;
      return route.fulfill(stream({ text: 'Discarded reply' }, { done: true })).catch(() => {});
    }
    return route.fulfill(posts === 2
      ? stream({ error: 'Synthetic failure' })
      : stream({ text: 'Synthetic recovery' }, { done: true }));
  });
  await page.goto('/faq');
  await page.getByRole('button', { name: 'Ask SegueAI' }).click();
  const dialog = page.getByRole('dialog');
  const message = dialog.getByRole('textbox', { name: 'Message' });
  await message.fill('Visitor workflow');
  await message.press('Shift+Enter');
  await expect(message).toHaveValue('Visitor workflow\n');
  await message.press('Enter');
  await expect(dialog.getByText('Thinking…')).toBeVisible();
  await message.fill('Duplicate');
  await message.press('Enter');
  await expect.poll(() => posts).toBe(1);
  await dialog.getByRole('button', { name: 'Stop response' }).click();
  await expect(dialog.getByText('Response stopped.')).toBeVisible();
  await dialog.getByRole('button', { name: 'Retry' }).click();
  await expect(dialog.getByText('Synthetic failure')).toBeVisible();
  await dialog.getByRole('button', { name: 'Retry' }).click();
  await expect(dialog.getByText('Synthetic recovery')).toBeVisible();
  await message.fill('Another question');
  await message.press('Enter');
  await expect.poll(() => posts).toBe(4);
  await dialog.getByRole('button', { name: 'New conversation' }).click();
  release();
  await expect(dialog.getByRole('button', { name: 'What is SegueVisit?' })).toBeVisible();
  await expect(dialog.getByText('Discarded reply')).toHaveCount(0);
});

for (const [name, viewport, theme] of [
  ['desktop', { width: 1440, height: 900 }, 'light'],
  ['tablet', { width: 768, height: 1024 }, 'dark'],
  ['mobile', { width: 390, height: 700 }, 'dark'],
]) {
  test(`fits the ${name} viewport and reports disabled service accurately`, async ({ page, request }) => {
    // Exercise the real disabled endpoint and warm the route on the dev server.
    const healthResponse = await request.get('/api/ai/chat');
    expect(await healthResponse.json()).toMatchObject({ status: 'unavailable' });
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript((value) => localStorage.setItem('seguevisit-theme', value), theme);
    await page.goto('/demo');
    const launcher = page.getByRole('button', { name: 'Ask SegueAI' });
    await launcher.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Unavailable', { exact: true })).toBeVisible();
    await expect(dialog.getByText('Online', { exact: true })).toHaveCount(0);
    await expect(dialog.getByRole('textbox', { name: 'Message' })).toBeInViewport();
    await expect(dialog).toHaveCSS('animation-name', 'none');
    const box = await dialog.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
    if (process.env.AI_SCREENSHOT_DIR) {
      await page.screenshot({ path: `${process.env.AI_SCREENSHOT_DIR}/ask-segueai-${name}.png` });
    }
    await page.keyboard.press('Escape');
    await expect(launcher).toBeFocused();
  });
}
