/** Part of a Markdown file of this repository, shown on one page of the documentation. */
export interface DocSource {
  /** Path from the root of the repository. */
  readonly file: string;
  /** The headings to show, each with everything under it. The whole file when absent. */
  readonly only?: readonly string[];
  /** The headings to leave out. */
  readonly omit?: readonly string[];
}

export interface DocPage {
  readonly id: string;
  readonly path: string;
  readonly sources: readonly DocSource[];
}

/**
 * The documentation, page by page.
 *
 * The text is not written here or anywhere else in the site: it is the text of the READMEs,
 * read when the site is built. The navigation and the sitemap come from this list too.
 */
export const DOC_PAGES = [
  {
    id: 'guide',
    path: '/docs',
    sources: [
      {
        file: 'README.md',
        only: [
          'Supported stack',
          'Install',
          'Define catalogs',
          'Minimal Angular setup',
          'Minimal Analog setup',
          'Astro setup',
          'Translate templates',
          'Locale switching',
          'Fallback and error semantics',
          'SSR behavior',
          'Validating catalogs',
        ],
      },
    ],
  },
  {
    id: 'angular',
    path: '/docs/angular',
    sources: [{ file: 'packages/angular/README.md', omit: ['Licence'] }],
  },
  {
    id: 'analog',
    path: '/docs/analog',
    sources: [{ file: 'packages/analog/README.md', omit: ['Licence'] }],
  },
  {
    id: 'astro',
    path: '/docs/astro',
    sources: [{ file: 'packages/astro/README.md', omit: ['Package boundaries', 'Licence'] }],
  },
  {
    id: 'messages',
    path: '/docs/messages',
    sources: [
      {
        file: 'README.md',
        only: ['Writing messages', 'Migrating from simple interpolation'],
      },
      { file: 'packages/core/README.md', only: ['Catalog grammar', 'Dynamic keys'] },
    ],
  },
  {
    id: 'remote-catalogs',
    path: '/docs/remote-catalogs',
    sources: [
      { file: 'README.md', only: ['Remote catalogs'] },
      { file: 'packages/core/README.md', only: ['Remote catalogs on a server'] },
      {
        file: 'packages/tooling/README.md',
        only: [
          'A copy of the remote catalogs in the server bundle',
          'Recommended setup for a remote-catalog project',
        ],
      },
    ],
  },
  {
    id: 'cli',
    path: '/docs/cli',
    sources: [{ file: 'packages/cli/README.md', omit: ['Licence'] }],
  },
  { id: 'recipes', path: '/docs/recipes', sources: [{ file: 'docs/recipes.md' }] },
] as const satisfies readonly DocPage[];

export type DocPageId = (typeof DOC_PAGES)[number]['id'];
