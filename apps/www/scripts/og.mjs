// Draws the image shared links show, one per language: node scripts/og.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const site = new URL('..', import.meta.url);
const copy = JSON.parse(readFileSync(new URL('src/app/content/site-copy.glossa.json', site)));
const mark = readFileSync(new URL('public/favicon.svg', site), 'utf8');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });

for (const [locale, messages] of Object.entries(copy)) {
  await page.setContent(`<!doctype html><html lang="${locale}"><style>
    body { margin: 0; width: 1200px; height: 630px; box-sizing: border-box; padding: 72px 80px;
      display: flex; flex-direction: column; justify-content: space-between; color: #f8fafc;
      font-family: Inter, sans-serif;
      background: radial-gradient(circle at 10% 0, #1f4650, transparent 45%),
        radial-gradient(circle at 95% 25%, #352c52, transparent 45%), #050609; }
    header { display: flex; align-items: center; gap: 20px; font-size: 36px; font-weight: 700; }
    header svg { width: 64px; height: 64px; }
    h1 { margin: 0; max-width: 1000px; font-size: 68px; line-height: 1.15; font-weight: 800;
      letter-spacing: -0.03em; }
    ul { display: flex; gap: 14px; margin: 0; padding: 0; list-style: none; font-size: 22px; }
    li { padding: 8px 18px; border: 1px solid #ffffff30; border-radius: 99px; background: #ffffff10; }
  </style><header>${mark} Etyma</header><h1>${messages['site.footer.tagline']}</h1>
  <ul><li>MessageFormat 2</li><li>Angular</li><li>AnalogJS</li><li>Astro</li><li>MIT</li></ul></html>`);
  await page.evaluate('document.fonts.ready');
  const image = await page.screenshot({ type: 'jpeg', quality: 88 });
  writeFileSync(
    new URL(locale === 'en' ? 'public/og.jpg' : `public/og-${locale}.jpg`, site),
    image,
  );
}

await browser.close();
