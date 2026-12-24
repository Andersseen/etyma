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
