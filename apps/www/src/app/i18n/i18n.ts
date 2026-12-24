import { cloudflareCatalogStore, createHttpMessageLoader, defineRemoteI18n } from '@etyma/core';
import fallback from '@etyma/tooling/catalogs';

import contract from './etyma.generated';
import { catalogUrl, I18N_PROJECT } from './project';

/**
 * The application's i18n definition.
 *
 * Glossa owns every runtime catalog, including the source locale. The generated contract keeps
 * keys and MessageFormat parameter types exact without bundling translation JSON locally.
 *
 * No visitor waits for Glossa: a page is rendered with the catalogs at hand - this Worker's,
 * the data center's or the build's - and older ones are renewed after the response. The dev
 * server skips the cache, so an edit in Glossa shows on reload.
 */
const load = createHttpMessageLoader(catalogUrl, undefined, {
  timeoutMs: 3_000,
  cache: import.meta.env.PROD ? { store: cloudflareCatalogStore() } : undefined,
  fallback,
});

export const i18n = defineRemoteI18n({
  locales: I18N_PROJECT.locales,
  sourceLocale: I18N_PROJECT.sourceLocale,
  contract,
  loaders: {
    en: load,
    es: load,
    uk: load,
  },
});
