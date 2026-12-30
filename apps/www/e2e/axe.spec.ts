import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('axe finds nothing', () => {
  for (const colorScheme of ['dark', 'light'] as const) {
    for (const [screen, viewport] of [
      ['desktop', { width: 1280, height: 900 }],
      ['mobile', { width: 390, height: 844 }],
    ] as const) {
      for (const path of ['/', '/docs', '/docs/cli', '/es', '/uk/docs']) {
        test(`on ${path}, ${colorScheme}, ${screen}`, async ({ page }) => {
          await page.setViewportSize(viewport);
          await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
          await page.goto(path, { waitUntil: 'networkidle' });

          // Sections appear as they enter the screen, and axe skips what is transparent.
          await page.evaluate(async () => {
            for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight / 2) {
              window.scrollTo({ top: y, behavior: 'instant' });
              await new Promise(resolve => setTimeout(resolve, 60));
            }
          });

          const { violations } = await new AxeBuilder({ page }).analyze();
          const found = violations.flatMap(({ id, nodes }) =>
            nodes.map(({ target }) => `${id}: ${target.join(' ')}`),
          );

          expect(found).toEqual([]);
        });
      }
    }
  }
});
