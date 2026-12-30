import { spawn, type ChildProcess } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type RequestListener, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { expect, test } from '@playwright/test';

/**
 * What a visitor gets while Glossa is slow, down or has just been edited.
 *
 * Each test starts its own Worker from a copy of the production build whose Glossa address is
 * a server controlled here. Nothing else changes, and the application needs no test switch.
 */
const app = fileURLToPath(new URL('..', import.meta.url));
const PORT = 8790;

const down: RequestListener = (_request, response) => {
  response.writeHead(503).end('down');
};
const never: RequestListener = () => undefined;

let glossa: RequestListener;
let asked: string[];
let remote: Server;
let worker: ChildProcess;
let dir: string;
/** Everything the Worker has printed. */
let log: string;

test.describe('remote catalogs', () => {
  test.skip(
    process.env['ETYMA_E2E_BASE_URL'] !== undefined,
    'needs the local build, not a deployment',
  );
  // One Worker at a time: they share a port, and the response times measured are its own.
  test.describe.configure({ mode: 'serial', timeout: 90_000 });

  test.beforeEach(async () => {
    asked = [];
    glossa = down;
    remote = createServer((request, response) => {
      asked.push(request.url ?? '');
      glossa(request, response);
    });
    await new Promise<void>(resolve => remote.listen(0, '127.0.0.1', resolve));

    dir = mkdtempSync(join(tmpdir(), 'etyma-www-'));
    cpSync(join(app, 'dist/analog/public'), join(dir, 'site'), { recursive: true });
    const origin = `http://127.0.0.1:${(remote.address() as AddressInfo).port}`;
    const code = join(dir, 'site/_worker.js');

    for (const file of readdirSync(code, { recursive: true, encoding: 'utf8' })) {
      if (/\.m?js$/.test(file)) {
        const source = readFileSync(join(code, file), 'utf8');
        writeFileSync(
          join(code, file),
          source.replaceAll('https://glossa.andersseen.dev/i18n/', `${origin}/i18n/`),
        );
      }
    }

    worker = spawn(
      process.execPath,
      [
        join(app, 'node_modules/wrangler/bin/wrangler.js'),
        ...['pages', 'dev', join(dir, 'site')],
        ...['--port', String(PORT), '--persist-to', join(dir, 'state')],
        ...['--compatibility-date', '2025-11-01', '--compatibility-flags', 'nodejs_compat'],
      ],
      { cwd: dir, stdio: ['ignore', 'pipe', 'pipe'] },
    );
    log = '';
    for (const stream of [worker.stdout, worker.stderr]) {
      stream?.on('data', (chunk: Buffer) => (log += chunk.toString()));
    }
    // A static file, so the page each test asks for is the first this Worker renders.
    await expect
      .poll(
        () =>
          fetch(`http://localhost:${PORT}/favicon.svg`).then(
            r => r.status,
            () => 0,
          ),
        {
          timeout: 60_000,
        },
      )
      .toBe(200);
  });

  test.afterEach(async () => {
    const exited = new Promise(resolve => worker.once('exit', resolve));
    worker.kill();
    await exited;
    remote.closeAllConnections();
    remote.close();
    rmSync(dir, { recursive: true, force: true });
  });

  const get = async (path: string): Promise<{ status: number; html: string; ms: number }> => {
    const start = performance.now();
    const response = await fetch(`http://localhost:${PORT}${path}`);
    const html = await response.text();

    return { status: response.status, html, ms: performance.now() - start };
  };

  test('a server that has never reached Glossa still answers with every text', async () => {
    const page = await get('/es/docs');

    expect(page.status).toBe(200);
    expect(page.html).toContain('Define i18n una vez');
  });

  test('no page waits for Glossa', async () => {
    glossa = never;
    const first = await get('/es/docs');
    expect(first.status).toBe(200);

    const times: number[] = [];
    for (let visit = 0; visit < 10; visit++) {
      times.push((await get('/es/docs')).ms);
    }
    times.sort((a, b) => a - b);

    expect(asked.length).toBeGreaterThan(0);
    // The median: one slow render on a busy machine says nothing about the catalogs.
    expect(times[5]).toBeLessThan(100);
  });

  test('an edit is picked up behind the response, and survives an outage', async () => {
    glossa = (_request, response) => {
      response.setHeader('content-type', 'application/json');
      response.end(JSON.stringify({ nav: { docs: 'Recién editado' } }));
    };

    expect((await get('/es/docs')).html).not.toContain('Recién editado');
    await expect.poll(async () => (await get('/es/docs')).html).toContain('Recién editado');

    glossa = down;
    expect((await get('/es/docs')).html).toContain('Recién editado');
  });

  test('simultaneous visits in different languages keep their own texts', async () => {
    const pages = await Promise.all(
      Array.from(
        { length: 24 },
        (_, index) => ['/docs', '/es/docs', '/uk/docs'][index % 3] ?? '',
      ).map(async path => ({ path, ...(await get(path)) })),
    );
    const texts: Record<string, string> = {
      '/docs': 'The source locale stays unprefixed',
      '/es/docs': 'El idioma fuente queda sin prefijo',
      '/uk/docs': 'Джерельна мова лишається',
    };

    for (const { path, html } of pages) {
      const body = html.replace(/<script id="ng-state"[^>]*>.*?<\/script>/s, '');

      for (const [own, text] of Object.entries(texts)) {
        expect(body.includes(text), `${path} contains the text of ${own}`).toBe(own === path);
      }
    }
  });

  test('rendering a page needs nothing only a browser has', async () => {
    // Angular's `afterNextRender` ran on the server too, and the home page asked for `window`.
    // The page came out right, so nothing but this log ever said so.
    for (const path of ['/', '/es', '/uk/docs/messages', '/']) {
      expect((await get(path)).status).toBe(200);
    }

    await expect.poll(() => log).toContain('/uk/docs/messages');
    expect(log).not.toMatch(/ReferenceError|is not defined/);
  });
});
