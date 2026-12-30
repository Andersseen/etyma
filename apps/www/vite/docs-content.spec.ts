import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { DOC_PAGES } from '../src/app/content/docs-pages';
import { createDocs, type DocContent } from './docs-content';

const html = (content: DocContent) => content.blocks.map(block => block.html).join('');

describe('createDocs', () => {
  let root: string;
  const write = (file: string, text: string) => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
  };

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'etyma-docs-'));
    write(
      'README.md',
      '# Name\n\n## Install\n\nSee [core](packages/core#deep-part), [below](#use), [law](LICENSE).\n\n' +
        '### Details\n\nMore.\n\n## Use\n\nText.\n\n## Licence\n\nMIT.\n',
    );
    write('packages/core/README.md', '# Core\n\nIntro.\n\n## Use\n\n### Deep part\n\nHere.\n');
  });

  afterEach(() => {
    rmSync(root, { recursive: true });
  });

  it('shows the chosen sections with everything under them, and no title', () => {
    const docs = createDocs(
      [{ id: 'a', path: '/docs', sources: [{ file: 'README.md', only: ['Install'] }] }],
      root,
    );

    expect(html(docs.content('a'))).toContain('<h3 id="details">Details</h3>');
    expect(html(docs.content('a'))).not.toMatch(/Name|Text\.|MIT/);
    expect(docs.content('a').sections).toEqual([{ id: 'install', text: 'Install' }]);
  });

  it('raises a section taken from deeper down to the top of the page', () => {
    const docs = createDocs(
      [
        {
          id: 'a',
          path: '/docs',
          sources: [{ file: 'packages/core/README.md', only: ['Deep part'] }],
        },
      ],
      root,
    );

    expect(html(docs.content('a'))).toContain('<h2 id="deep-part">');
  });

  it('turns links between files into links between pages, or to GitHub', () => {
    const docs = createDocs(
      [
        { id: 'a', path: '/docs', sources: [{ file: 'README.md', only: ['Install'] }] },
        { id: 'b', path: '/docs/core', sources: [{ file: 'packages/core/README.md' }] },
      ],
      root,
    );
    const page = html(docs.content('a'));

    expect(page).toContain('href="/docs/core#deep-part"');
    expect(page).toContain('href="https://github.com/Andersseen/etyma/blob/main/README.md#use"');
    expect(page).toContain('href="https://github.com/Andersseen/etyma/blob/main/LICENSE"');
  });

  it('gives a heading two files share an id of its own', () => {
    const docs = createDocs(
      [
        {
          id: 'a',
          path: '/docs',
          sources: [{ file: 'README.md' }, { file: 'packages/core/README.md' }],
        },
      ],
      root,
    );

    expect(docs.content('a').sections.map(({ id }) => id)).toEqual([
      'install',
      'use',
      'licence',
      'use-1',
    ]);
  });

  it('fails when a README renames a section the site shows', () => {
    const docs = () =>
      createDocs(
        [{ id: 'a', path: '/docs', sources: [{ file: 'README.md', only: ['Setup'] }] }],
        root,
      );

    expect(docs).toThrow('README.md no longer has a section called "Setup"');
  });

  it('colours every code sample of the real documentation without changing its text', () => {
    const docs = createDocs(DOC_PAGES, resolve(import.meta.dirname, '../../..'));
    const text = (markup: string) =>
      markup
        .replace(/<[^>]+>/g, '')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&');
    const samples = DOC_PAGES.flatMap(({ id }) => docs.content(id).blocks).filter(
      block => block.kind === 'code',
    );

    expect(samples.length).toBeGreaterThan(50);

    for (const sample of samples) {
      expect(text(sample.html)).toBe(sample.code);
    }
  });

  it('writes every section into the search index as plain text', () => {
    const docs = createDocs(
      [{ id: 'a', path: '/docs', sources: [{ file: 'README.md', only: ['Install'] }] }],
      root,
    );

    expect(docs.search()).toEqual([
      {
        page: 'a',
        path: '/docs',
        id: 'install',
        heading: 'Install',
        text: 'See core, below, law.',
      },
      { page: 'a', path: '/docs', id: 'details', heading: 'Details', text: 'More.' },
    ]);
  });
});
