import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

/** The public catalog Glossa serves for each locale. */
const localeCatalog = (locale: string) => new RegExp(`/i18n/etyma-www/${locale}\\.json$`);
const switchLocale = async (page: Page, locale: string) => {
  await page.getByTestId('language-trigger').click();
  await page.getByTestId(`switch-${locale}`).click();
};

test.describe('hydration', () => {
  test('never renders the source language before the translation arrives', async ({ page }) => {
    const englishSeen: string[] = [];

    // Sampled while the page loads rather than after it: a flash of the source language is
    // over long before `waitForLoadState` returns, which is exactly why it is easy to ship.
    await page.addInitScript(() => {
      const seen: string[] = [];
      (window as unknown as { __etymaSeen: string[] }).__etymaSeen = seen;

      const sample = () => {
        const text = document.querySelector('[data-testid="lede"]')?.textContent;

        if (text && !seen.includes(text)) {
          seen.push(text);
        }
      };

      const observer = new MutationObserver(sample);
      document.addEventListener('DOMContentLoaded', () => {
        sample();
        observer.observe(document.body, { subtree: true, childList: true, characterData: true });
      });
    });

    await page.goto('/es/docs');
    await expect(page.getByTestId('lede')).toHaveText(
      'El idioma fuente queda sin prefijo. Los idiomas secundarios viven bajo /es y /uk, y sus catálogos se cargan solo cuando alguien los pide.',
    );

    englishSeen.push(
      ...(await page.evaluate(() => (window as unknown as { __etymaSeen: string[] }).__etymaSeen)),
    );

    expect(englishSeen).not.toContain(
      'The source locale stays unprefixed. Secondary locales live under /es and /uk, and their catalogs are loaded only when a visitor asks for them.',
    );
    expect(englishSeen).toEqual([
      'El idioma fuente queda sin prefijo. Los idiomas secundarios viven bajo /es y /uk, y sus catálogos se cargan solo cuando alguien los pide.',
    ]);
  });

  test('does not fetch a catalog the server already sent', async ({ page }) => {
    const requested: string[] = [];
    page.on('request', request => requested.push(new URL(request.url()).pathname));

    await page.goto('/es/docs');
    await expect(page.getByTestId('lede')).toHaveText(
      'El idioma fuente queda sin prefijo. Los idiomas secundarios viven bajo /es y /uk, y sus catálogos se cargan solo cuando alguien los pide.',
    );
    await page.waitForLoadState('networkidle');

    expect(requested.filter(path => localeCatalog('es').test(path))).toEqual([]);
  });

  test('fetches a catalog only when the visitor asks for that language', async ({ page }) => {
    const requested: string[] = [];
    page.on('request', request => requested.push(new URL(request.url()).pathname));

    await page.goto('/docs');
    await page.waitForLoadState('networkidle');

    // The server sends the requested source catalog through transfer state; the browser only
    // reaches Glossa when the visitor switches to another locale.
    expect(requested.filter(path => localeCatalog('es').test(path))).toEqual([]);
    expect(requested.filter(path => localeCatalog('uk').test(path))).toEqual([]);

    await switchLocale(page, 'uk');
    await expect(page.getByTestId('lede')).toHaveText(
      'Джерельна мова лишається без префікса. Додаткові мови живуть під /es і /uk, а їхні каталоги завантажуються лише за потреби.',
    );

    expect(requested.filter(path => localeCatalog('uk').test(path))).toHaveLength(1);
    expect(requested.filter(path => localeCatalog('es').test(path))).toEqual([]);
  });

  test('reports no hydration mismatch', async ({ page }) => {
    const problems: string[] = [];
    page.on('console', message => {
      if (message.type() === 'error' || message.type() === 'warning') {
        problems.push(message.text());
      }
    });
    page.on('pageerror', error => problems.push(error.message));

    await page.goto('/uk/docs/angular');
    await expect(page.getByTestId('lede')).toHaveText(
      'Компоненти інжектять один типізований i18n-handle. Шаблони викликають t(), посилання — path(), а зміни мови проходять через signals.',
    );
    await page.waitForLoadState('networkidle');

    expect(problems.filter(text => /NG0500|NG050[0-9]|hydration/i.test(text))).toEqual([]);
  });

  test('is interactive after hydration', async ({ page }) => {
    await page.goto('/es/docs');

    await switchLocale(page, 'uk');

    await expect(page.getByTestId('lede')).toHaveText(
      'Джерельна мова лишається без префікса. Додаткові мови живуть під /es і /uk, а їхні каталоги завантажуються лише за потреби.',
    );
  });
});
