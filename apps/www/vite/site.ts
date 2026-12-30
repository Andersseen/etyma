import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import type { Plugin } from 'vite';

import { sitemap } from '../recipes/sitemap.js';
import { DOC_PAGES } from '../src/app/content/docs-pages.js';
import { SITE_COPY } from '../src/app/content/site-copy.js';
import { SAMPLES } from '../src/app/content/samples.js';
import { I18N_PROJECT } from '../src/app/i18n/project.js';
import { SITE_ORIGIN } from '../src/app/seo/site.js';
import { createDocs } from './docs-content.js';
import { highlight } from './highlight.js';

const DOCS = 'virtual:etyma-docs/';
const FACTS = 'virtual:etyma-facts';
const SEARCH = 'virtual:etyma-search';
const CODE = 'virtual:etyma-samples';

/**
 * What the site prepares while it is built: the documentation from the READMEs, every code
 * sample already coloured, the search index, the released version, the sitemap and `llms.txt`.
 */
export function siteContent(): Plugin {
  const root = resolve(import.meta.dirname, '../../..');

  return {
    name: 'etyma-www-content',

    resolveId(id) {
      return [CODE, FACTS, SEARCH].includes(id) || id.startsWith(DOCS) ? `\0${id}` : undefined;
    },

    load(id) {
      if (id === `\0${FACTS}`) {
        const manifest = resolve(root, 'packages/core/package.json');
        const { version } = JSON.parse(readFileSync(manifest, 'utf8')) as { version: string };
        this.addWatchFile(manifest);

        return `export default ${JSON.stringify({ version })};`;
      }

      if (id === `\0${CODE}`) {
        const samples = Object.entries(SAMPLES).map(([name, { code, language }]) => [
          name,
          { code, html: highlight(code, language) },
        ]);

        return `export default ${JSON.stringify(Object.fromEntries(samples))};`;
      }

      if (id === `\0${SEARCH}` || id.startsWith(`\0${DOCS}`)) {
        const docs = createDocs(DOC_PAGES, root);

        for (const file of docs.files) {
          this.addWatchFile(file);
        }

        const content =
          id === `\0${SEARCH}` ? docs.search() : docs.content(id.slice(DOCS.length + 1));

        return `export default ${JSON.stringify(content)};`;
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

        const { docs, footer } = SITE_COPY.en;

        this.emitFile({
          type: 'asset',
          fileName: 'llms.txt',
          source: [
            '# Etyma',
            '',
            `> ${footer.tagline}.`,
            '',
            '## Documentation',
            '',
            ...DOC_PAGES.map(({ id, path }) => `- [${docs.titles[id]}](${SITE_ORIGIN}${path})`),
            '',
          ].join('\n'),
        });
      }
    },
  };
}
