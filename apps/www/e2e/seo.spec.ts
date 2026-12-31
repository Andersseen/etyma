import { expect, test, type Page } from '@playwright/test';

import { SITE_ORIGIN } from '../src/app/seo/site';

async function alternates(page: Page): Promise<Record<string, string>> {
  return page.evaluate(() =>
    Object.fromEntries(
      Array.from(document.head.querySelectorAll('link[rel="alternate"]')).map(link => [
        link.getAttribute('hreflang') ?? '',
        link.getAttribute('href') ?? '',
      ]),
    ),
  );
}

const canonical = (page: Page) => page.locator('link[rel="canonical"]');
const switchLocale = async (page: Page, locale: string) => {
  await page.getByTestId('language-trigger').click();
  await page.getByTestId(`switch-${locale}`).click();
};

test.describe('localized SEO metadata', () => {
  test('sets lang and dir on the document', async ({ page }) => {
    await page.goto('/es/docs');

    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  });

  test('the canonical URL is absolute and names this page', async ({ page }) => {
    await page.goto('/uk/docs/angular');

    await expect(canonical(page)).toHaveAttribute('href', `${SITE_ORIGIN}/uk/docs/angular`);
  });

  test('every translation of the page is listed, plus x-default', async ({ page }) => {
    await page.goto('/es/docs');

    expect(await alternates(page)).toEqual({
      en: `${SITE_ORIGIN}/docs`,
      es: `${SITE_ORIGIN}/es/docs`,
      uk: `${SITE_ORIGIN}/uk/docs`,
      'x-default': `${SITE_ORIGIN}/docs`,
    });
  });

  test('x-default points at the unprefixed source locale', async ({ page }) => {
    await page.goto('/uk/docs/angular');

    expect((await alternates(page))['x-default']).toBe(`${SITE_ORIGIN}/docs/angular`);
  });

  test('the alternates on the source-locale page are the same set', async ({ page }) => {
    await page.goto('/docs');

    expect(await alternates(page)).toEqual({
      en: `${SITE_ORIGIN}/docs`,
      es: `${SITE_ORIGIN}/es/docs`,
      uk: `${SITE_ORIGIN}/uk/docs`,
      'x-default': `${SITE_ORIGIN}/docs`,
    });
  });

  test('metadata follows a navigation that stays in the same language', async ({ page }) => {
    // The regression this exists for: metadata written once at bootstrap keeps describing
    // the page the visitor arrived on, forever, on every page after it.
    await page.goto('/es/docs');
    await expect(canonical(page)).toHaveAttribute('href', `${SITE_ORIGIN}/es/docs`);

    await page.getByTestId('docs-nav-angular').click();
    await expect(page).toHaveURL('/es/docs/angular');

    await expect(canonical(page)).toHaveAttribute('href', `${SITE_ORIGIN}/es/docs/angular`);
    expect(await alternates(page)).toEqual({
      en: `${SITE_ORIGIN}/docs/angular`,
      es: `${SITE_ORIGIN}/es/docs/angular`,
      uk: `${SITE_ORIGIN}/uk/docs/angular`,
      'x-default': `${SITE_ORIGIN}/docs/angular`,
    });
  });

  test('metadata follows a language switch', async ({ page }) => {
    await page.goto('/es/docs/angular');

    await switchLocale(page, 'uk');
    await expect(page).toHaveURL('/uk/docs/angular');

    await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
    await expect(canonical(page)).toHaveAttribute('href', `${SITE_ORIGIN}/uk/docs/angular`);
  });

  test('hydration does not duplicate what the server already rendered', async ({ page }) => {
    await page.goto('/es/docs');
    await page.waitForLoadState('networkidle');

    await expect(canonical(page)).toHaveCount(1);
    expect(Object.keys(await alternates(page))).toHaveLength(4);
  });

  test('the alternates are in the server response, not added by the browser', async ({
    request,
  }) => {
    const html = await (await request.get('/es/docs')).text();

    expect(html).toContain(`<link rel="canonical" href="${SITE_ORIGIN}/es/docs"`);
    expect(html).toContain(`hreflang="x-default" href="${SITE_ORIGIN}/docs"`);
  });

  test('the server response describes the page in its own language', async ({ request }) => {
    const html = await (await request.get('/es')).text();

    expect(html).toMatch(/<title>Etyma — [^<]+<\/title>/);
    expect(html).toContain('<meta name="description" content="Etyma es un toolkit');
    expect(html).toContain(`<meta property="og:url" content="${SITE_ORIGIN}/es"`);
    expect(html).toContain(`<meta property="og:image" content="${SITE_ORIGIN}/og-es.jpg"`);
    expect((await request.get('/og-es.jpg')).headers()['content-type']).toBe('image/jpeg');
    expect(html).toContain('<meta property="og:locale" content="es_ES"');
    expect(html).toContain('"@type":"SoftwareSourceCode"');
  });

  test('page metadata follows a navigation', async ({ page }) => {
    await page.goto('/uk/docs');
    await expect(page).toHaveTitle(/\| Etyma$/);

    await page.getByTestId('docs-nav-angular').click();
    await expect(page).toHaveURL('/uk/docs/angular');

    await expect(page).toHaveTitle('Використовуйте Etyma з Angular | Etyma');
    await expect(page.locator('meta[name="description"]')).toHaveCount(1);
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(2);
    expect(
      await page.locator('script[type="application/ld+json"]').first().textContent(),
    ).toContain('Використовуйте Etyma з Angular');
  });
});

test.describe('URLs that are not pages', () => {
  for (const [path, lang, title] of [
    ['/missing', 'en', 'Page not found'],
    ['/es/docs/missing', 'es', 'Página no encontrada'],
    ['/uk/missing', 'uk', 'Сторінку не знайдено'],
  ] as const) {
    test(`${path} is a translated 404 that claims no canonical URL`, async ({ request, page }) => {
      const response = await request.get(path);
      const html = await response.text();

      expect(response.status()).toBe(404);
      expect(html).toContain(title);
      expect(html).not.toMatch(/<link[^>]+(canonical|hreflang)/);

      // Hydration must not put back what the server left out.
      await page.goto(path, { waitUntil: 'networkidle' });
      await expect(page.getByTestId('title')).toHaveText(title);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.locator('link[rel="canonical"], link[hreflang]')).toHaveCount(0);

      await page.getByTestId('to-home').click();
      await expect(page).toHaveURL(lang === 'en' ? '/' : `/${lang}`);
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
    });
  }

  test('the source-locale prefix is an HTTP redirect', async ({ request }) => {
    const response = await request.get('/en/docs?tab=api', { maxRedirects: 0 });

    expect(response.status()).toBe(301);
    expect(response.headers()['location']).toBe('/docs?tab=api');
  });
});
