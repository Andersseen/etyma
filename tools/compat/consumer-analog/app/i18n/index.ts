import { defineI18n } from '@etyma/core';

export const i18n = defineI18n({
  locales: ['en', 'es'],
  sourceLocale: 'en',
  source: {
    home: { title: 'Home' },
    docs: { title: 'Documentation' },
    changelog: { title: 'Changelog' },
    notFound: { title: 'Page not found' },
  },
  loaders: { es: () => import('./es.json') },
});
