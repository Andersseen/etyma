// @vitest-environment node
import { resolve } from 'node:path';

import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import { SAMPLES } from './samples';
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

/** The part of a sample under its `// name` comment. */
function part(code: string, name: string): string {
  const parts = code.split(/^\/\/ (.+)\n/m);

  return parts[parts.indexOf(name) + 1] ?? '';
}

const CATALOG = JSON.stringify({ home: { title: 'Hello' } });
const DEFINITION = {
  'i18n.ts': SAMPLES.define.code,
  'en.json': CATALOG,
  'es.json': CATALOG,
  'uk.json': CATALOG,
};
const IMPORTS = `
  import { type ApplicationConfig, provideZonelessChangeDetection } from '@angular/core';
  import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
  import { provideFileRouter } from '@analogjs/router';
  import { provideEtymaAnalog, withLocalizedRoutes } from '@etyma/analog';
  import { injectI18n, provideEtyma } from '@etyma/angular';
  import { i18n } from './i18n';
`;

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

describe('the quick start on the home page', { timeout: 60_000 }, () => {
  it('compiles in an Angular application', () => {
    const { code } = SAMPLES.angular;

    expect(
      compile({
        ...DEFINITION,
        'angular.ts': `${IMPORTS}
          export const config: ApplicationConfig = { ${part(code, 'app.config.ts')} };
          export class AnyComponent { ${part(code, 'any component')} }`,
      }),
    ).toEqual([]);
  });

  it('compiles in an Analog application', () => {
    expect(
      compile({
        ...DEFINITION,
        'analog.ts': `${IMPORTS}
          export const config: ApplicationConfig = {
            ${part(SAMPLES.analog.code, 'app.config.ts')}
          };`,
      }),
    ).toEqual([]);
  });
});
