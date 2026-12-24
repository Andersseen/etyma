import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { build } from 'vite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  json,
  startFixtureServer,
  status,
  type FixtureServer,
} from './__testing__/fixture-server.js';
import { etymaCatalogSnapshot } from './vite.js';

let dir: string;
let server: FixtureServer;

beforeEach(async () => {
  dir = mkdtempSync(join(tmpdir(), 'etyma-snapshot-'));
  writeFileSync(
    join(dir, 'entry.js'),
    `import catalogs from '@etyma/tooling/catalogs';\nglobalThis.catalogs = catalogs;\n`,
  );
  server = await startFixtureServer({
    '/en.json': json({ title: 'Hello' }),
    '/es.json': json({ title: 'Hola' }),
    '/broken.json': status(503, 'down'),
  });
});

afterEach(async () => {
  await server.close();
  rmSync(dir, { recursive: true, force: true });
});

async function bundle(locales: string[], ssr: boolean, plugin = snapshot(locales)) {
  const outDir = join(dir, ssr ? 'server' : 'client');

  await build({
    root: dir,
    configFile: false,
    logLevel: 'silent',
    plugins: [plugin],
    build: { outDir, ssr, rollupOptions: { input: join(dir, 'entry.js') } },
  });

  return readdirSync(outDir, { recursive: true, encoding: 'utf8' })
    .filter(file => /\.m?js$/.test(file))
    .map(file => readFileSync(join(outDir, file), 'utf8'))
    .join('\n');
}

const snapshot = (locales: string[]) =>
  etymaCatalogSnapshot({ remote: `${server.origin}/{locale}.json`, locales });

describe('etymaCatalogSnapshot', () => {
  it('compiles every locale into the server bundle', async () => {
    const code = await bundle(['en', 'es'], true);

    expect(code).toContain('Hello');
    expect(code).toContain('Hola');
  });

  it('keeps the catalogs out of the browser bundle, and does not download them for it', async () => {
    const code = await bundle(['en', 'es'], false);

    expect(code).not.toContain('Hello');
    expect(code).not.toContain('Hola');
    expect(server.requests).toEqual([]);
  });

  it('downloads once however many server bundles a build makes', async () => {
    const plugin = snapshot(['en']);

    await bundle(['en'], true, plugin);
    await bundle(['en'], true, plugin);

    expect(server.requests).toEqual(['/en.json']);
  });

  it('fails the build when a catalog cannot be downloaded', async () => {
    await expect(bundle(['en', 'broken'], true)).rejects.toThrow(/broken\.json \(HTTP 503/);
  });

  it('rejects a remote without a {locale} placeholder', () => {
    expect(() =>
      etymaCatalogSnapshot({ remote: 'https://x.dev/en.json', locales: ['en'] }),
    ).toThrow(/\{locale\}/);
  });
});
