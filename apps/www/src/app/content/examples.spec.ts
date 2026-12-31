// @vitest-environment node
import { resolve } from 'node:path';

import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import { TYPE_EXAMPLE } from './type-example';

const ROOT = resolve(import.meta.dirname, '../../..');
const DIRECTORY = resolve(ROOT, 'src/examples');

/** Type-checks files that exist only in this test, with the options of the site itself. */
function compile(files: Readonly<Record<string, string>>): { line: number; message: string }[] {
  const { config } = ts.readConfigFile(resolve(ROOT, 'tsconfig.json'), path =>
    ts.sys.readFile(path),
  ) as { config: object };
  const { options } = ts.parseJsonConfigFileContent(
    { ...config, include: [], files: ['none.ts'] },
    ts.sys,
    ROOT,
  );
  const sources = new Map(
    Object.entries(files).map(([name, text]) => [resolve(DIRECTORY, name), text]),
  );
  const host = ts.createCompilerHost(options);
  const fromDisk = ts.createCompilerHost(options);

  host.directoryExists = path => path === DIRECTORY || ts.sys.directoryExists(path);
  host.fileExists = path => sources.has(path) || fromDisk.fileExists(path);
  host.readFile = path => sources.get(path) ?? fromDisk.readFile(path);
  host.getSourceFile = (path, languageVersion, ...rest) => {
    const text = sources.get(path);

    return text === undefined
      ? fromDisk.getSourceFile(path, languageVersion, ...rest)
      : ts.createSourceFile(path, text, languageVersion);
  };

  const program = ts.createProgram(
    [...sources.keys()].filter(path => path.endsWith('.ts')),
    { ...options, noEmit: true },
    host,
  );

  return ts.getPreEmitDiagnostics(program).map(({ file, start = 0, messageText }) => ({
    line: file === undefined ? 0 : file.getLineAndCharacterOfPosition(start).line + 1,
    message: ts.flattenDiagnosticMessageText(messageText, '\n'),
  }));
}

describe('the errors on the home page', { timeout: 60_000 }, () => {
  it('are the ones TypeScript reports, on the same lines', () => {
    const reported = compile({
      'type-example.ts': TYPE_EXAMPLE.map(({ code }) => code).join('\n'),
    });
    const shown = TYPE_EXAMPLE.flatMap(({ error }, index) =>
      error === undefined ? [] : [{ line: index + 1, error }],
    );

    expect(reported.map(({ line }) => line)).toEqual(shown.map(({ line }) => line));

    shown.forEach(({ error }, index) => {
      for (const words of error.split('…')) {
        expect(reported[index]?.message).toContain(words.trim());
      }
    });
  });
});
