import { describe, expect, it } from 'vitest';

import { searchDocs, type DocSection } from './docs-search';

const section = (heading: string, text: string): DocSection => ({
  page: 'guide',
  path: '/docs',
  id: heading.toLowerCase(),
  heading,
  text,
});

const SECTIONS = [
  section('Routes', 'The locale is in the URL, and hydration keeps it.'),
  section('Hydration', 'The catalog travels with the page.'),
  section('Install', 'pnpm add @etyma/core'),
];

const headings = (query: string) =>
  searchDocs(SECTIONS, query).map(({ section: { heading } }) => heading);

describe('searchDocs', () => {
  it('puts a word in the heading before the same word in the text', () => {
    expect(headings('hydration')).toEqual(['Hydration', 'Routes']);
  });

  it('asks for every word, in any order and case', () => {
    expect(headings('URL locale')).toEqual(['Routes']);
    expect(headings('locale pnpm')).toEqual([]);
  });

  it('finds nothing for an empty query', () => {
    expect(headings('  ')).toEqual([]);
  });

  it('marks the word as the text writes it', () => {
    expect(searchDocs(SECTIONS, 'url')[0]?.excerpt).toEqual([
      'The locale is in the ',
      'URL',
      ', and hydration keeps it.',
    ]);
  });
});
