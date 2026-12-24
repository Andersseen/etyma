import { expect, test } from '@playwright/test';

import { DOC_PAGES } from '../src/app/content/docs-pages';
import { I18N_PROJECT } from '../src/app/i18n/project';
import { SITE_ORIGIN } from '../src/app/seo/site';

test.describe('documentation', () => {
  for (const { id, path } of DOC_PAGES) {
    test(`${path} is a documentation page the server renders whole`, async ({ request, page }) => {
      const response = await request.get(path);
      // The transferred catalog still holds messages no page shows.
      const html = (await response.text()).replace(/<script id="ng-state"[^>]*>.*?<\/script>/s, '');

      expect(response.status()).toBe(200);
      expect(html).toContain('class="token');
      expect(html).not.toContain('production behaviors are covered');

      await page.goto(path);
      await expect(page.getByTestId(`docs-nav-${id}`)).toHaveAttribute('aria-current', 'page');
      await expect(page.locator('h1')).toHaveCount(1);
      expect(await page.locator('.docs-content h2').count()).toBeGreaterThan(0);
    });
  }

  test('every internal link names a page, and a heading that is on it', async ({ page }) => {
    const ids = new Map<string, Set<string>>();
    const links: string[] = [];

    for (const { path } of DOC_PAGES) {
      await page.goto(`/es${path}`);
      ids.set(
        `/es${path}`,
        new Set(await page.locator('[id]').evaluateAll(all => all.map(({ id }) => id))),
      );
      links.push(
        ...(await page
          .locator('.docs-content a[href], .docs-toc a[href]')
          .evaluateAll(all => all.map(link => link.getAttribute('href') ?? ''))),
      );
    }

    const internal = links.filter(href => !/^https?:/.test(href));
    expect(internal.length).toBeGreaterThan(20);

    for (const href of internal) {
      const [path = '', fragment] = href.split('#');

      expect([...ids.keys()], `${href} leads nowhere`).toContain(path);

      if (fragment !== undefined) {
        expect([...(ids.get(path) ?? [])], `${href} has no such heading`).toContain(fragment);
      }
    }
  });

  test('the previous addresses redirect for good', async ({ request }) => {
    for (const [from, to] of [
      ['/docs/button', '/docs/angular'],
      ['/es/docs/button?tab=api', '/es/docs/angular?tab=api'],
      ['/uk/docs/themes', '/uk/docs/analog'],
      ['/docs/themes/', '/docs/analog'],
    ] as const) {
      const response = await request.get(from, { maxRedirects: 0 });

      expect(response.status(), from).toBe(301);
      expect(response.headers()['location']).toBe(to);
    }
  });

  test('the sitemap lists every page in every language, and nothing else', async ({ request }) => {
    const xml = await (await request.get('/sitemap.xml')).text();
    const listed = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url ?? '');
    const expected = ['/', ...DOC_PAGES.map(({ path }) => path)].flatMap(path =>
      I18N_PROJECT.locales.map(locale =>
        locale === 'en'
          ? `${SITE_ORIGIN}${path}`
          : `${SITE_ORIGIN}/${locale}${path === '/' ? '' : path}`,
      ),
    );

    expect([...listed].sort()).toEqual([...expected].sort());

    for (const url of listed) {
      const path = url.slice(SITE_ORIGIN.length);

      expect((await request.get(path, { maxRedirects: 0 })).status(), path).toBe(200);
    }
  });

  test('a code sample can be copied', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/docs/angular', { waitUntil: 'networkidle' });

    const frame = page.locator('.docs-content .code-frame').first();
    await frame.getByRole('button', { name: 'Copy' }).click();

    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      await frame.locator('code').textContent(),
    );
  });
});
