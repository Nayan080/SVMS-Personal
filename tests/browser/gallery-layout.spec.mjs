import { expect, test } from '@playwright/test';

for (const width of [375, 768, 1280, 1440]) {
  test(`gallery loading and thumbnail selection keep the layout fixed at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const gallery = page.locator('.growth-pin-gallery');
    const chart = page.locator('#growth-chart');
    const coordinates = () => page.evaluate(() => {
      function rect(selector) {
        const { x, y, width, height } = document.querySelector(selector).getBoundingClientRect();
        return [x + scrollX, y + scrollY, width, height];
      }
      return [rect('.growth-pin-gallery'), rect('#growth-title'), rect('#growth-chart + *')];
    });
    await expect(gallery).toHaveAttribute('aria-busy', 'true');
    const initial = await coordinates();
    await chart.locator('figure').scrollIntoViewIfNeeded();
    const trigger = chart.locator('.pin-trigger');
    await expect(trigger).toBeVisible();
    const image = gallery.locator('.pin-map img');
    await expect.poll(() => image.evaluate(node => node.naturalWidth)).toBeGreaterThan(0);
    expect(await coordinates()).toEqual(initial);

    async function checkOptions(reference) {
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      const options = gallery.locator('button[data-place]');
      await expect(options).toHaveCount(4);
      for (const option of await options.all()) {
        const caption = await option.getAttribute('aria-label');
        await option.focus();
        await page.keyboard.press('Enter');
        await expect(image).toHaveAttribute('alt', caption);
        expect(await coordinates()).toEqual(reference);
      }
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
      expect(await coordinates()).toEqual(reference);
    }

    await checkOptions(initial);
    await chart.getByRole('radio', { name: /V1 UI/ }).click();
    const v1Bounds = await coordinates();
    await chart.locator('figure').scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate(node => node.naturalWidth)).toBeGreaterThan(0);
    expect(await coordinates()).toEqual(v1Bounds);
    await checkOptions(v1Bounds);
  });
}

for (const width of [375, 768, 1280, 1440]) {
  test('Agent Relay options keep the preview and page width stable at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const chart = page.locator('#growth-chart');
    const options = chart.getByRole('radio');
    await expect(options).toHaveCount(4);
    const first = options.first();
    await first.click();
    await expect(first).toHaveAttribute('aria-checked', 'true');
    await page.evaluate(() => document.fonts.ready);

    const layout = () => chart.evaluate(section => {
      const bounds = element => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return [x + scrollX, y + scrollY, width, height];
      };
      return {
        pageWidth: document.documentElement.scrollWidth,
        section: bounds(section),
        tree: bounds(section.querySelector('[role=radiogroup]')),
        preview: bounds(section.querySelector('article')),
        following: bounds(section.nextElementSibling),
      };
    });

    const before = await layout();
    expect(before.pageWidth).toBe(width);
    for (const option of await options.all()) {
      await option.click();
      await expect(option).toHaveAttribute('aria-checked', 'true');
      expect(await layout()).toEqual(before);
    }
  });
}
