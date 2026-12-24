interface Sample {
  readonly language: 'ts' | 'astro';
  readonly code: string;
}

/** The code shown on the home page. The build colours it; see `vite/site.ts`. */
export const SAMPLES = {
  define: {
    language: 'ts',
    code: `// i18n.ts
import { defineI18n } from '@etyma/core';
import en from './en.json';

export const i18n = defineI18n({
  locales: ['en', 'es', 'uk'],
  sourceLocale: 'en',
  source: en,
  loaders: {
    es: () => import('./es.json'),
    uk: () => import('./uk.json'),
  },
});`,
  },
  angular: {
    language: 'ts',
    code: `// app.config.ts
providers: [provideZonelessChangeDetection(), provideEtyma(i18n)]

// any component
protected readonly i18n = injectI18n(i18n);
protected readonly t = this.i18n.t;

// template
<h1>{{ t('home.title') }}</h1>
<p>{{ t('inbox.count', { count: 3 }) }}</p>`,
  },
  analog: {
    language: 'ts',
    code: `// app.config.ts
providers: [
  provideZonelessChangeDetection(),
  provideFileRouter(withLocalizedRoutes()),
  provideClientHydration(withEventReplay()),
  provideEtyma(i18n),
  // lang, dir, canonical and hreflang
  provideEtymaAnalog({ origin: 'https://example.com' }),
]`,
  },
  astro: {
    language: 'astro',
    code: `---
// src/pages/blog.astro
import { createAstroI18n } from '@etyma/astro';
import { i18n } from '../i18n';

const etyma = await createAstroI18n(Astro, i18n);
---
<html lang={etyma.locale} dir={etyma.direction}>
  <h1>{etyma.t('blog.title')}</h1>
</html>`,
  },
} as const satisfies Readonly<Record<string, Sample>>;

export type SampleName = keyof typeof SAMPLES;
