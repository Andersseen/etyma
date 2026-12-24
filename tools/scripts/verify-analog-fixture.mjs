/* global document, location, window -- the callbacks passed to `page` run in the browser */
/**
 * Serves a built Analog fixture and checks what a build alone cannot: the HTML of each URL,
 * hydration, and a language change through a button and through a plain link.
 */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { join } from 'node:path';

import { repoRoot } from './pack.mjs';

/** Page files, Markdown, an extra route and a catch-all, each in both languages. */
const pages = [
  ['/', 'en', 'Home'],
  ['/es', 'es', 'Inicio'],
  ['/docs', 'en', 'Documentation'],
  ['/es/docs', 'es', 'Documentación'],
  ['/en/docs', 'en', 'Documentation'],
  ['/about', 'en', 'About this fixture'],
  ['/es/about', 'es', 'About this fixture'],
  ['/changelog', 'en', 'Changelog'],
  ['/es/changelog', 'es', 'Cambios'],
  ['/missing', 'en', 'Page not found'],
  ['/es/missing', 'es', 'Página no encontrada'],
];

export async function verifyAnalogFixture(cwd) {
  const port = await freePort();
  const origin = `http://localhost:${port}`;
  const server = spawn('node', ['dist/analog/server/index.mjs'], {
    cwd,
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', 'ignore', 'inherit'],
  });

  try {
    await reachable(origin);

    return [...(await checkHtml(origin)), ...(await checkBrowser(origin))];
  } finally {
    server.kill();
  }
}

async function checkHtml(origin) {
  const failures = [];

  for (const [path, locale, heading] of pages) {
    const response = await fetch(origin + path);
    const html = await response.text();
    const missing = path.endsWith('/missing');
    const lang = /<html[^>]*\blang="([^"]*)"/.exec(html)?.[1];
    const title = /<h1[^>]*>([^<]*)/.exec(html)?.[1];

    if (lang !== locale || title !== heading) {
      failures.push(
        `${path} rendered "${title}" with lang="${lang}", expected "${heading}" in ${locale}`,
      );
    }

    if (response.status !== (missing ? 404 : 200) || html.includes('rel="canonical"') === missing) {
      failures.push(`${path} answered ${response.status}, or its canonical link is wrong`);
    }
  }

  const redirect = await fetch(`${origin}/en/docs?tab=api`, { redirect: 'manual' });
  const location = redirect.headers.get('location');

  if (redirect.status !== 301 || location !== '/docs?tab=api') {
    failures.push(`/en/docs answered ${redirect.status} to "${location}", expected 301 to /docs`);
  }

  return failures;
}

async function checkBrowser(origin) {
  const { chromium } = createRequire(join(repoRoot, 'apps/playground/package.json'))(
    '@playwright/test',
  );
  const executablePath = process.env['ETYMA_CHROMIUM_PATH'];
  const browser = await chromium.launch(executablePath === undefined ? {} : { executablePath });
  const failures = [];

  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(10_000);
    page.on('pageerror', error => failures.push(`page error: ${error.message}`));
    page.on('console', message => {
      if (message.type() === 'error' || /NG05\d\d/.test(message.text())) {
        failures.push(`console: ${message.text()}`);
      }
    });

    const expectDocs = async (step, path, locale, heading) => {
      const settled = await page
        .waitForFunction(
          expected =>
            location.pathname === expected.path &&
            document.documentElement.lang === expected.locale &&
            document.querySelector('#locale')?.textContent === expected.locale &&
            document.querySelector('h1')?.textContent === expected.heading,
          { path, locale, heading },
        )
        .then(
          () => true,
          () => false,
        );

      if (!settled) failures.push(`${step}: expected ${path} in ${locale}, got ${page.url()}`);
    };
    const inSpanish = step => expectDocs(step, '/es/docs', 'es', 'Documentación');
    const inEnglish = step => expectDocs(step, '/docs', 'en', 'Documentation');

    await page.goto(`${origin}/es/docs`, { waitUntil: 'networkidle' });
    await inSpanish('after hydration');
    // A full page load would pass every other check without the router having done anything.
    await page.evaluate(() => (window.sameDocument = true));

    await page.click('#link-en');
    await inEnglish('link to English');
    await page.click('#link-es');
    await inSpanish('link to Spanish');
    await page.click('#switch-en');
    await inEnglish('button to English');
    await page.click('#switch-es');
    await inSpanish('button to Spanish');
    await page.goBack();
    await inEnglish('back');

    if (!(await page.evaluate(() => window.sameDocument === true))) {
      failures.push('a language change reloaded the page instead of navigating');
    }
  } finally {
    await browser.close();
  }

  return failures;
}

async function reachable(origin) {
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      await fetch(origin);
      return;
    } catch {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  throw new Error(`The built server never answered on ${origin}.`);
}

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once('error', reject);
    probe.listen(0, () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}
