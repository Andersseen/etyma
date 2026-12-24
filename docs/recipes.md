# Recipes

Small pieces that most multilingual sites need and that depend too much on each site to be part
of a package. Copy them and change what you need.

## A sitemap with every language

A search engine finds the translations of a page through its `hreflang` links, which
`provideEtymaAnalog()` already writes. A sitemap says the same before the page is visited. This
function turns a list of paths into one, with the same addresses the router uses:

```ts
import { createLocaleRouter } from '@etyma/core';

export interface SitemapOptions {
  /** Your production domain, the same one you give `provideEtymaAnalog()`. */
  readonly origin: string;
  readonly locales: readonly string[];
  readonly sourceLocale: string;
  /** Every page once, by the path it has in the source locale. */
  readonly paths: readonly string[];
}

export function sitemap({ origin, locales, sourceLocale, paths }: SitemapOptions): string {
  const router = createLocaleRouter({ locales, sourceLocale });
  const address = (path: string, locale: string) =>
    new URL(router.localize(path, locale), origin).href;

  const urls = paths.flatMap(path => {
    const alternates = [
      ...locales.map(locale => [locale, address(path, locale)]),
      ['x-default', address(path, sourceLocale)],
    ].map(
      ([hreflang, href]) =>
        `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${href}" />`,
    );

    return locales.map(locale =>
      ['  <url>', `    <loc>${address(path, locale)}</loc>`, ...alternates, '  </url>'].join('\n'),
    );
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}
```

Give it every page once, and write the result while the site is built. In a Vite project, a few
lines of `vite.config.ts` are enough:

```ts
const sitemapFile = {
  name: 'sitemap',
  generateBundle() {
    if (this.environment.name === 'client') {
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: sitemap({
          origin: 'https://example.com',
          locales: ['en', 'es', 'uk'],
          sourceLocale: 'en',
          paths: ['/', '/docs', '/pricing'],
        }),
      });
    }
  },
};
```

Then name it in `robots.txt`: `Sitemap: https://example.com/sitemap.xml`.

List only pages that answer 200 and are not redirects. The
[website of Etyma](https://etyma.andersseen.dev/sitemap.xml) is built with this same function.

In Astro, use the official [`@astrojs/sitemap`](https://docs.astro.build/en/guides/integrations-guide/sitemap/)
integration, whose `i18n` option writes the same links.

## The language of the browser on a first visit

Etyma never guesses: the URL decides the language, so a link always shows what its author saw.
You can still welcome a new visitor in their own language, as long as you only do it on the home
page and only once. This server middleware for AnalogJS sends a first visit to `/` to `/es` when
the browser prefers Spanish:

```ts
// src/server/middleware/first-visit.ts
import { defineEventHandler, getCookie, getHeader, sendRedirect, setCookie, setHeader } from 'h3';

import { preferredLocale } from './preferred-locale';

const LOCALES = ['en', 'es', 'uk'];
const SOURCE_LOCALE = 'en';

export default defineEventHandler(event => {
  if (event.method !== 'GET' || event.path.split('?')[0] !== '/') {
    return undefined;
  }

  // The home page now depends on the visitor, so no shared cache may keep it.
  setHeader(event, 'cache-control', 'private, no-store');

  if (getCookie(event, 'visited') !== undefined) {
    return undefined;
  }

  setCookie(event, 'visited', '1', { path: '/', maxAge: 31_536_000, sameSite: 'lax' });

  const locale = preferredLocale(getHeader(event, 'accept-language'), LOCALES);

  return locale === undefined || locale === SOURCE_LOCALE
    ? undefined
    : sendRedirect(event, `/${locale}`, 302);
});
```

It reads the `Accept-Language` header with this function:

```ts
/** The configured locale an `Accept-Language` header asks for first, if there is one. */
export function preferredLocale(
  header: string | undefined,
  locales: readonly string[],
): string | undefined {
  const wanted = (header ?? '')
    .split(',')
    .map(entry => {
      const [tag = '', ...params] = entry.split(';').map(part => part.trim().toLowerCase());
      const quality = params.find(param => param.startsWith('q='));

      return { tag, quality: quality === undefined ? 1 : Number(quality.slice(2)) };
    })
    .filter(({ tag, quality }) => tag !== '' && quality > 0)
    .sort((a, b) => b.quality - a.quality);

  for (const { tag } of wanted) {
    const match =
      locales.find(locale => locale.toLowerCase() === tag) ??
      locales.find(locale => locale.toLowerCase().split('-')[0] === tag.split('-')[0]);

    if (match !== undefined) {
      return match;
    }
  }

  return undefined;
}
```

Why it is written this way:

- **Only `/`, never a deep link.** `/docs` shared by a colleague stays `/docs`.
- **Only once.** The cookie is what lets that visitor choose the source locale afterwards. Without
  it, `/` would always send them back.
- **Search engines are not redirected.** Their crawlers normally send no `Accept-Language`, so
  they index `/` as it is.
- **Not for a home page that is a static file or kept by a CDN.** A server has to see the request.

Astro has this built in for pages rendered on demand: compare
[`Astro.preferredLocale`](https://docs.astro.build/en/guides/internationalization/#browser-language-detection)
with your locales on the home page, and set the same cookie before `Astro.redirect()`.
