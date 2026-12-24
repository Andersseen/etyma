import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { createApp, toWebHandler } from 'h3';
import { describe, expect, it } from 'vitest';

import firstVisit from './first-visit';
import { preferredLocale } from './preferred-locale';
import { sitemap } from './sitemap';

const read = (file: string) => readFileSync(resolve(import.meta.dirname, file), 'utf8');

describe('the published recipes', () => {
  it.each(['sitemap.ts', 'first-visit.ts', 'preferred-locale.ts'])(
    'show %s exactly as it is tested here',
    file => {
      expect(read('../../../docs/recipes.md')).toContain('```ts\n' + read(file) + '```');
    },
  );
});

describe('sitemap', () => {
  it('lists each page once per language, with every translation of it', () => {
    const xml = sitemap({
      origin: 'https://example.com',
      locales: ['en', 'es'],
      sourceLocale: 'en',
      paths: ['/', '/docs'],
    });

    expect([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url)).toEqual([
      'https://example.com/',
      'https://example.com/es',
      'https://example.com/docs',
      'https://example.com/es/docs',
    ]);
    expect(xml.match(/hreflang="es" href="https:\/\/example\.com\/es\/docs"/g)).toHaveLength(2);
    expect(xml.match(/hreflang="x-default" href="https:\/\/example\.com\/docs"/g)).toHaveLength(2);
  });
});

describe('preferredLocale', () => {
  it.each([
    ['es-MX,es;q=0.9,en;q=0.8', 'es'],
    ['fr-FR, uk;q=0.7, en;q=0.3', 'uk'],
    ['en;q=0.4, es;q=0.6', 'es'],
    ['es;q=0, en', 'en'],
    ['de', undefined],
    ['*', undefined],
    ['', undefined],
    [undefined, undefined],
  ])('reads %j as %j', (header, expected) => {
    expect(preferredLocale(header, ['en', 'es', 'uk'])).toBe(expected);
  });

  it('prefers the exact region over the first one of that language', () => {
    expect(preferredLocale('pt-BR', ['pt-PT', 'pt-BR'])).toBe('pt-BR');
  });
});

describe('the first visit', () => {
  const visit = (path: string, headers: Record<string, string>) =>
    toWebHandler(
      createApp()
        .use(firstVisit)
        .use(() => 'page'),
    )(new Request(`https://example.com${path}`, { headers }));

  it('goes to the language of the browser', async () => {
    const response = await visit('/?from=mail', { 'accept-language': 'es-ES,es;q=0.9' });

    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe('/es');
    expect(response.headers.get('set-cookie')).toContain('visited=1');
    expect(response.headers.get('cache-control')).toBe('private, no-store');
  });

  it.each([
    ['a second visit', '/', { 'accept-language': 'es', cookie: 'visited=1' }],
    ['a deep link', '/docs', { 'accept-language': 'es' }],
    ['a browser in the source language', '/', { 'accept-language': 'en' }],
    ['a crawler', '/', {}],
  ])('leaves %s where it is', async (_, path, headers) => {
    expect((await visit(path, headers)).status).toBe(200);
  });
});
