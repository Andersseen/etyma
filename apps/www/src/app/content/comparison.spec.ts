import { describe, expect, it } from 'vitest';

import { COMPARED, COMPARISON_SOURCES, REASON_SOURCES, textParts } from './comparison';
import { SITE_COPY } from './site-copy';

const linked = (text: string): number =>
  textParts(text).filter(({ kind }) => kind === 'link').length;

describe.each(Object.entries(SITE_COPY))('the comparison in %s', (_, { comparison }) => {
  it('has a text for every cell', () => {
    expect(comparison.rows.map(({ cells }) => cells.length)).toEqual(
      COMPARISON_SOURCES.map(() => COMPARED.length),
    );
    expect(comparison.reasons).toHaveLength(REASON_SOURCES.length);
  });

  it('links the cells that have a source, and only those', () => {
    expect(comparison.rows.map(({ cells }) => cells.map(linked))).toEqual(
      COMPARISON_SOURCES.map(row => row.map(source => (source === null ? 0 : 1))),
    );
    expect(comparison.reasons.map(linked)).toEqual(
      REASON_SOURCES.map(source => (source === null ? 0 : 1)),
    );
  });
});
