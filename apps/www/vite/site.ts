import { resolve } from 'node:path';

import type { Plugin } from 'vite';

import { sitemap } from '../recipes/sitemap.js';
import { DOC_PAGES } from '../src/app/content/docs-pages.js';
import { SAMPLES } from '../src/app/content/samples.js';
import { I18N_PROJECT } from '../src/app/i18n/project.js';
import { SITE_ORIGIN } from '../src/app/seo/site.js';
import { createDocs } from './docs-content.js';
import { highlight } from './highlight.js';

const DOCS = 'virtual:etyma-docs/';
const CODE = 'virtual:etyma-samples';

/**
 * What the site prepares while it is built: the documentation from the READMEs, every code
 * sample already coloured, and the sitemap. None of it costs the visitor any JavaScript.
 */
export function siteContent(): Plugin {
  const root = resolve(import.meta.dirname, '../../..');

  return {
    name: 'etyma-www-content',

    resolveId(id) {
      return id === CODE || id.startsWith(DOCS) ? `\0${id}` : undefined;
    },

    load(id) {
      if (id === `\0${CODE}`) {
        const samples = Object.entries(SAMPLES).map(([name, { code, language }]) => [
          name,
          { code, html: highlight(code, language) },
        ]);

        return `export default ${JSON.stringify(Object.fromEntries(samples))};`;
      }

      if (id.startsWith(`\0${DOCS}`)) {
        const docs = createDocs(DOC_PAGES, root);

        for (const file of docs.files) {
          this.addWatchFile(file);
        }

        return `export default ${JSON.stringify(docs.content(id.slice(DOCS.length + 1)))};`;
      }

      return undefined;
    },

    generateBundle() {
      if (this.environment.name === 'client') {
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: sitemap({
            origin: SITE_ORIGIN,
            locales: I18N_PROJECT.locales,
            sourceLocale: I18N_PROJECT.sourceLocale,
            paths: ['/', ...DOC_PAGES.map(({ path }) => path)],
          }),
        });
      }
    },
  };
}
