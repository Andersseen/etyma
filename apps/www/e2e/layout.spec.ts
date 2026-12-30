import { expect, type Page, test } from '@playwright/test';

const WIDTHS = [320, 360, 390, 768, 820, 1024, 1160];

/**
 * What sticks out of the window. The page clips it, so `scrollWidth` stays equal to the window
 * and says nothing; the boxes have to be measured one by one.
 */
async function outside(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    /** Drawn past the edges on purpose, and carrying no content. */
    const decoration = '.hero-backdrop, .cta-glow';
    const scrolls = (element: Element): boolean =>
      ['auto', 'scroll'].includes(getComputedStyle(element).overflowX);
    const insideScroller = (element: Element): boolean => {
      for (let node = element.parentElement; node !== null; node = node.parentElement) {
        if (scrolls(node)) {
          return true;
        }
      }

      return false;
    };

    return Array.from(document.querySelectorAll('body *')).flatMap(element => {
      const { left, right, width, height } = element.getBoundingClientRect();
      const fits = left >= -1 && right <= window.innerWidth + 1;

      // A box of 1 px is text for screen readers only.
      if (
        fits ||
        width <= 1 ||
        height <= 1 ||
        !element.checkVisibility({ visibilityProperty: true }) ||
        element.closest(decoration) !== null ||
        insideScroller(element)
      ) {
        return [];
      }

      return [`<${element.localName} class="${element.className}"> ${left} to ${right}`];
    });
  });
}

test.describe('layout', () => {
  for (const locale of ['', '/es', '/uk']) {
    for (const path of ['/', '/docs', '/docs/cli', '/docs/messages']) {
      const url = locale === '' ? path : `${locale}${path === '/' ? '' : path}`;

      test(`nothing on ${url} is wider than the window`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto(url, { waitUntil: 'networkidle' });

        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height: 900 });
          // Polled, because the header changes size with a transition.
          await expect.poll(() => outside(page), `${width} px`).toEqual([]);
        }
      });
    }
  }
});
