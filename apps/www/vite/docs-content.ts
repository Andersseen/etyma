import { readFileSync } from 'node:fs';
import { posix, resolve } from 'node:path';

import { Marked, type Token, type Tokens } from 'marked';

import type { DocPage, DocSource } from '../src/app/content/docs-pages.js';
import type { DocSection } from '../src/app/content/docs-search.js';
import { highlight } from './highlight.js';

export type DocBlock =
  | { readonly kind: 'prose'; readonly html: string }
  | {
      readonly kind: 'code';
      readonly language: string;
      readonly code: string;
      readonly html: string;
    };

export interface DocContent {
  readonly blocks: readonly DocBlock[];
  /** The page's sections, for the list of contents. */
  readonly sections: readonly { readonly id: string; readonly text: string }[];
}

interface Heading {
  readonly token: Tokens.Heading;
  readonly file: string;
  /** The fragment GitHub gives the heading, which is what the READMEs link to. */
  readonly anchor: string;
}

const REPOSITORY = 'https://github.com/Andersseen/etyma/blob/main/';

const plain = (heading: Tokens.Heading): string => heading.text.replace(/[`*]/g, '');

const anchorOf = (heading: Tokens.Heading): string =>
  plain(heading)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-');

const isHeading = (token: Token): token is Tokens.Heading => token.type === 'heading';

/**
 * Turns the repository's own Markdown files into the pages of the documentation.
 *
 * The READMEs stay the only place where the documentation is written: a section renamed there
 * and still named here fails the build, and a link between two files becomes a link between
 * the pages that show them.
 */
export function createDocs(
  pages: readonly DocPage[],
  root: string,
): {
  readonly files: readonly string[];
  content(id: string): DocContent;
  /** Every section of every page, as plain text. */
  search(): readonly (Omit<DocSection, 'page'> & { readonly page: string })[];
} {
  const marked = new Marked();
  const read = (file: string): Token[] => marked.lexer(readFileSync(resolve(root, file), 'utf8'));

  const documents = pages.map(page => {
    const headings: Heading[] = [];
    const tokens = page.sources.flatMap(source => {
      const chosen = select(read(source.file), source);

      headings.push(
        ...chosen
          .filter(isHeading)
          .map(token => ({ token, file: source.file, anchor: anchorOf(token) })),
      );

      return chosen.map(token => ({ token, file: source.file }));
    });

    return { page, tokens, headings, ids: uniqueIds(headings) };
  });

  /** Where a link written in `file` leads on this site, or on GitHub when no page shows it. */
  const resolveLink = (href: string, file: string, from: DocPage): string => {
    if (/^[a-z]+:/.test(href)) {
      return href;
    }

    const [target = '', anchor = ''] = href.split('#');
    const absolute =
      target === '' ? file : posix.normalize(posix.join(posix.dirname(file), target));
    const targetFile = /^packages\/[^/]+\/?$/.test(absolute)
      ? posix.join(absolute, 'README.md')
      : absolute;
    const wholeFile = anchor === '' || anchor === 'readme';

    // The page being written first: a section can be on more than one.
    for (const document of [...documents].sort(
      (a, b) => Number(b.page === from) - Number(a.page === from),
    )) {
      if (wholeFile) {
        if (document.page.sources.some(source => source.file === targetFile && !source.only)) {
          return document.page.path;
        }

        continue;
      }

      const found = document.headings.find(
        heading => heading.file === targetFile && heading.anchor === anchor,
      );

      if (found !== undefined) {
        return `${document.page.path}#${document.ids.get(found.token) ?? ''}`;
      }
    }

    return `${REPOSITORY}${targetFile}${wholeFile ? '' : `#${anchor}`}`;
  };

  return {
    search: () =>
      documents.flatMap(({ page, tokens, ids }) => {
        const sections: { id: string; heading: string; text: string }[] = [];

        for (const { token } of tokens) {
          if (isHeading(token)) {
            sections.push({ id: ids.get(token) ?? '', heading: plain(token), text: '' });
          } else {
            const section = sections.at(-1);

            if (section !== undefined) {
              section.text = `${section.text} ${textOf(token)}`.replace(/\s+/g, ' ').trim();
            }
          }
        }

        return sections.map(section => ({ page: page.id, path: page.path, ...section }));
      }),
    files: [
      ...new Set(pages.flatMap(({ sources }) => sources.map(({ file }) => resolve(root, file)))),
    ],
    content(id) {
      const document = documents.find(({ page }) => page.id === id);

      if (document === undefined) {
        throw new Error(`There is no documentation page "${id}".`);
      }

      const { page, tokens, headings, ids } = document;
      const blocks: DocBlock[] = [];
      let prose = '';
      const flush = (): void => {
        if (prose !== '') {
          blocks.push({ kind: 'prose', html: prose });
          prose = '';
        }
      };

      for (const { token, file } of tokens) {
        if (token.type === 'code') {
          const { lang = '', text } = token as Tokens.Code;
          const language = lang.split(' ')[0] ?? '';

          flush();
          blocks.push({ kind: 'code', language, code: text, html: highlight(text, language) });
        } else {
          prose += renderer(ids, href => resolveLink(href, file, page)).parser([token]);
        }
      }

      flush();

      return {
        blocks,
        sections: headings
          .filter(({ token }) => token.depth === 2)
          .map(({ token }) => ({ id: ids.get(token) ?? '', text: plain(token) })),
      };
    },
  };
}

/** What a reader sees of a piece of Markdown, without its marks. */
function textOf(token: Token): string {
  if (token.type === 'table') {
    const { header, rows } = token as Tokens.Table;

    return [header, ...rows]
      .flat()
      .map(cell => cell.tokens.map(textOf).join(''))
      .join(' ');
  }

  if (token.type === 'list') {
    return (token as Tokens.List).items.map(textOf).join(' ');
  }

  // `br` and the like have neither; a list item holds blocks, which need a space between them.
  if ('tokens' in token) {
    return (token.tokens ?? []).map(textOf).join(token.type === 'list_item' ? ' ' : '');
  }

  return 'text' in token ? (token.text as string) : '';
}

function renderer(
  ids: ReadonlyMap<Tokens.Heading, string>,
  link: (href: string) => string,
): Marked {
  return new Marked({
    renderer: {
      heading(token) {
        const id = ids.get(token) ?? '';
        const level = String(token.depth);

        return `<h${level} id="${id}">${this.parser.parseInline(token.tokens)}</h${level}>\n`;
      },
      link({ href, tokens }) {
        return `<a href="${link(href)}">${this.parser.parseInline(tokens)}</a>`;
      },
      code({ text, lang = '' }) {
        return `<pre tabindex="0"><code>${highlight(text, lang)}</code></pre>\n`;
      },
      table(token) {
        // A wide table scrolls on its own, and so has to be reachable by keyboard.
        const row = (cells: readonly Tokens.TableCell[], tag: 'th' | 'td'): string =>
          `<tr>${cells
            .map(cell => {
              // The corner above the row names is empty, and an empty cell heads nothing.
              const name = cell.text === '' ? 'td' : tag;

              return `<${name}>${this.parser.parseInline(cell.tokens)}</${name}>`;
            })
            .join('')}</tr>`;

        return (
          `<div class="docs-table" tabindex="0"><table><thead>${row(token.header, 'th')}</thead>` +
          `<tbody>${token.rows.map(cells => row(cells, 'td')).join('')}</tbody></table></div>\n`
        );
      },
    },
  });
}

/** The sections of a file a page shows, always starting at a second-level heading. */
function select(tokens: readonly Token[], source: DocSource): Token[] {
  const { only, omit = [] } = source;
  const names = new Set(tokens.filter(isHeading).map(plain));

  for (const name of [...(only ?? []), ...omit]) {
    if (!names.has(name)) {
      throw new Error(`${source.file} no longer has a section called "${name}".`);
    }
  }

  const chosen: Token[] = [];
  /** The level the chosen section starts at, or `undefined` outside one. */
  let level: number | undefined;
  let skipping: number | undefined;

  for (const token of tokens) {
    if (isHeading(token)) {
      if (token.depth === 1) {
        continue;
      }

      const name = plain(token);

      if (skipping !== undefined && token.depth <= skipping) {
        skipping = undefined;
      }

      if (level !== undefined && token.depth <= level) {
        level = undefined;
      }

      if (omit.includes(name)) {
        skipping = token.depth;
      } else if (only?.includes(name)) {
        level ??= token.depth;
      }
    }

    if (skipping !== undefined || (only !== undefined && level === undefined)) {
      continue;
    }

    if (isHeading(token) && level !== undefined) {
      token.depth -= level - 2;
    }

    chosen.push(token);
  }

  return chosen;
}

/** Two files on one page can use the same heading, and an `id` has to be unique. */
function uniqueIds(headings: readonly Heading[]): ReadonlyMap<Tokens.Heading, string> {
  const seen = new Map<string, number>();

  return new Map(
    headings.map(({ token, anchor }) => {
      const count = seen.get(anchor) ?? 0;
      seen.set(anchor, count + 1);

      return [token, count === 0 ? anchor : `${anchor}-${String(count)}`];
    }),
  );
}
