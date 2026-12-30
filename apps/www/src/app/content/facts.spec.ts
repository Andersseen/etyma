import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import { COMPATIBILITY } from './compatibility';

const ROOT = resolve(import.meta.dirname, '../../../../..');
const readme = readFileSync(resolve(ROOT, 'README.md'), 'utf8');
const supported = readme.slice(readme.indexOf('## Supported stack'));

/** Every version named in a text: `21`, `2.6`, `3` for `3.x`. */
const versions = (text: string): string[] =>
  [...text.matchAll(/\d+(?:\.\d+)?/g)].map(([version]) => version);

const peers = (name: string): Record<string, string> =>
  (
    JSON.parse(readFileSync(resolve(ROOT, `packages/${name}/package.json`), 'utf8')) as {
      peerDependencies: Record<string, string>;
    }
  ).peerDependencies;

describe('the versions on the home page', () => {
  it.each([
    ['Angular', COMPATIBILITY.angular],
    ['AnalogJS', COMPATIBILITY.analog],
    ['Astro', COMPATIBILITY.astro],
  ])('are the ones the guide gives for %s', (name, shown) => {
    const row = new RegExp(`^\\| ${name} +\\|(.*)\\|$`, 'm').exec(supported)?.[1] ?? '';

    for (const version of versions(shown)) {
      expect(versions(row)).toContain(version);
    }
  });

  it('are the ones the packages accept', () => {
    const majors = (range = ''): string[] => [...range.matchAll(/\^(\d+)/g)].map(m => m[1] ?? '');

    expect(versions(COMPATIBILITY.angular)).toEqual(majors(peers('angular')['@angular/core']));
    expect(versions(COMPATIBILITY.astro)).toEqual(majors(peers('astro')['astro']));
    expect(peers('analog')['@analogjs/router']).toBe('>=2.6.0 <4');
  });
});
