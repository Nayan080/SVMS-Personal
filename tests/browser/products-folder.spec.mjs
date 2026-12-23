import { expect, test } from '@playwright/test';

for (const width of [390, 768, 1280, 1440]) {
  for (const theme of ['light', 'dark']) {
    test('Products cards at ' + width + 'px in ' + theme, async ({ page, context }) => {
      const mobile = width < 1024;
      await page.setViewportSize({ width, height: mobile ? 844 : 900 });
      await page.emulateMedia({ reducedMotion: theme === 'dark' ? 'reduce' : 'no-preference' });
      await page.addInitScript(value => localStorage.setItem('seguevisit-theme', value), theme);
      await context.route(/^https:\/\/(projects|transcriber)\.segueit\.com\//, route => route.fulfill({ body: 'Product destination' }));
      await page.goto('/faq');
      if (mobile) await page.getByRole('button', { name: 'Toggle navigation menu' }).click();
      const trigger = page.getByRole('button', { name: 'Products folder, 2 items: PTMS and Transcriber' });
      const folder = trigger.locator('../..');
      const projects = folder.getByRole('group', { name: 'SegueIT Projects (PTMS)' });
      const transcriber = folder.getByRole('group', { name: 'SegueIT Transcriber' });
      const projectLink = projects.getByRole('link', { name: 'Open Projects' });
      const transcriptLink = transcriber.getByRole('link', { name: 'Open Transcriber' });
      const position = () => page.locator('#main-content').evaluate(el => el.offsetTop);
      const before = await position();
      await expect(projectLink).toHaveCount(0);
      await trigger.focus();
      await trigger.press('ArrowDown');
      await expect(projectLink).toBeFocused();
      await projectLink.press('ArrowDown');
      await expect(transcriptLink).toBeFocused();
      await expect.poll(async () => {
        const [a, b] = await Promise.all([projects.boundingBox(), transcriber.boundingBox()]);
        return a && b && a.x >= 0 && b.x >= 0 && a.x + a.width <= width && b.x + b.width <= width &&
          (mobile ? a.y + a.height <= b.y : a.x + a.width <= b.x);
      }).toBeTruthy();
      expect(await position()).toBe(before);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);

      if (!mobile && theme === 'light') {
        await expect(folder).toHaveAttribute('data-live', '');
        const box = await projects.boundingBox();
        await page.mouse.move(box.x + box.width / 2, box.y + 30);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width / 2 - 22, box.y + 45, { steps: 5 });
        await page.mouse.up();
        await expect.poll(async () => (await projects.boundingBox()).x).toBeLessThan(box.x - 5);
      } else await expect(folder).not.toHaveAttribute('data-live', '');

      await transcriptLink.press('Escape');
      await expect(trigger).toBeFocused();
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');

      for (const [link, url] of [[projectLink, 'https://projects.segueit.com/'], [transcriptLink, 'https://transcriber.segueit.com/']]) {
        await trigger.click();
        const popupPromise = page.waitForEvent('popup');
        await link.click();
        const popup = await popupPromise;
        await popup.waitForURL(url);
        await popup.close();
        await expect(trigger).toHaveAttribute('aria-expanded', 'false');
      }
      await trigger.click();
      await page.mouse.click(4, 5);
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });
  }
}
