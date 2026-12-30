import type { DocPageId } from './docs-pages';

/** One section of the documentation, as the build writes it into the search index. */
export interface DocSection {
  readonly page: DocPageId;
  readonly path: string;
  /** The fragment that opens the page at this section. */
  readonly id: string;
  readonly heading: string;
  readonly text: string;
}

export interface DocResult {
  readonly section: DocSection;
  /** The text around the first word found, in three parts so the word can be marked. */
  readonly excerpt: readonly [before: string, match: string, after: string];
}

const MAX_RESULTS = 12;
const BEFORE = 50;
const AFTER = 110;

/** The sections that hold every word of the query, those with the words in the heading first. */
export function searchDocs(sections: readonly DocSection[], query: string): readonly DocResult[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const [first] = words;

  if (first === undefined) {
    return [];
  }

  return sections
    .map(section => ({ section, score: score(section, words) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_RESULTS)
    .map(({ section }) => ({ section, excerpt: excerpt(section.text, first) }));
}

function score({ heading, text }: DocSection, words: readonly string[]): number {
  const title = heading.toLowerCase();
  const body = text.toLowerCase();
  let total = 0;

  for (const word of words) {
    const inTitle = title.includes(word);

    if (!inTitle && !body.includes(word)) {
      return 0;
    }

    total += inTitle ? 10 : 1;
  }

  // Of two headings with the same words, the one that says less besides them is the closer one.
  return title === words.join(' ') ? total + 10 : total;
}

function excerpt(text: string, word: string): DocResult['excerpt'] {
  const at = text.toLowerCase().indexOf(word);

  if (at === -1) {
    return [text.slice(0, BEFORE + AFTER), '', ''];
  }

  const start = Math.max(0, at - BEFORE);
  const end = at + word.length;

  return [
    `${start > 0 ? '…' : ''}${text.slice(start, at)}`,
    text.slice(at, end),
    text.slice(end, end + AFTER),
  ];
}
