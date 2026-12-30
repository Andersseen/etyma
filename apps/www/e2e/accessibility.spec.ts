import { expect, test } from '@playwright/test';

test.describe('accessibility', () => {
  for (const [path, menu, dark, light, language] of [
    ['/', 'Menu', 'Switch to dark theme', 'Switch to light theme', 'Language'],
    ['/es', 'Menú', 'Cambiar al tema oscuro', 'Cambiar al tema claro', 'Idioma'],
    ['/uk', 'Меню', 'Увімкнути темну тему', 'Увімкнути світлу тему', 'Мова'],
  ] as const) {
    test(`the header buttons on ${path} have a name`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 800 });
      await page.emulateMedia({ colorScheme: 'dark' });
      await page.goto(path, { waitUntil: 'networkidle' });

      const header = page.locator('.site-header');
      await expect(header.getByRole('button', { name: menu })).toBeVisible();
      await expect(header.getByRole('button', { name: language })).toBeVisible();

      await header.getByRole('button', { name: light }).click();
      await expect(header.getByRole('button', { name: dark })).toBeVisible();

      for (const button of await header.getByRole('button').all()) {
        await expect(button).toHaveAccessibleName(/\S/);
      }
    });
  }

  test('the language button is called what it shows', async ({ page }) => {
    for (const [path, width, name] of [
      ['/', 1280, 'Language: English'],
      ['/es', 1280, 'Idioma: Español'],
      ['/uk', 1280, 'Мова: Українська'],
      ['/uk', 390, 'Мова: uk'],
    ] as const) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);

      await expect(page.getByTestId('language-trigger')).toHaveAccessibleName(name, {
        ignoreCase: true,
      });
    }
  });

  test('the brand is not cut on a 360 px screen', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });

    for (const path of ['/', '/es', '/uk']) {
      await page.goto(path);

      const name = page.getByTestId('brand').locator('strong');
      await expect(name).toBeVisible();
      expect(await name.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
    }
  });

  test('the footer names every framework Etyma supports', async ({ page }) => {
    for (const path of ['/', '/es', '/uk']) {
      await page.goto(path);

      for (const framework of ['Angular', 'Analog', 'Astro']) {
        await expect(page.locator('.site-footer .footer-brand')).toContainText(framework);
        await expect(
          page.locator('.site-footer').getByRole('link', { name: framework }),
        ).toBeVisible();
      }
    }
  });

  for (const colorScheme of ['dark', 'light'] as const) {
    test(`code is readable in the ${colorScheme} theme`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });

      for (const path of ['/', '/docs', '/docs/messages', '/docs/cli']) {
        await page.goto(path, { waitUntil: 'networkidle' });

        const { count, failures } = await page.evaluate(() => {
          type Color = [number, number, number, number];
          const canvas = document.createElement('canvas').getContext('2d', {
            willReadFrequently: true,
          })!;
          const parse = (value: string): Color => {
            canvas.clearRect(0, 0, 1, 1);
            canvas.fillStyle = value;
            canvas.fillRect(0, 0, 1, 1);
            const [r = 0, g = 0, b = 0, a = 0] = canvas.getImageData(0, 0, 1, 1).data;

            return [r, g, b, a / 255];
          };
          const over = (top: Color, under: Color): Color => [
            top[0] * top[3] + under[0] * (1 - top[3]),
            top[1] * top[3] + under[1] * (1 - top[3]),
            top[2] * top[3] + under[2] * (1 - top[3]),
            1,
          ];
          const luminance = (color: Color): number => {
            const [r = 0, g = 0, b = 0] = color.slice(0, 3).map(channel => {
              const value = channel / 255;

              return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
            });

            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          const backgroundOf = (element: Element): Color => {
            const layers: Color[] = [];

            for (let node: Element | null = element; node !== null; node = node.parentElement) {
              const layer = parse(getComputedStyle(node).backgroundColor);
              layers.push(layer);

              if (layer[3] === 1) {
                break;
              }
            }

            return layers.reduceRight<Color>((under, top) => over(top, under), [255, 255, 255, 1]);
          };

          const nodes = Array.from(document.querySelectorAll('pre code, pre code span'));

          return {
            count: nodes.length,
            failures: nodes.flatMap(node => {
              const background = backgroundOf(node);
              const text = over(parse(getComputedStyle(node).color), background);
              const [light = 0, dark = 0] = [luminance(text), luminance(background)].sort(
                (a, b) => b - a,
              );
              const ratio = (light + 0.05) / (dark + 0.05);

              return ratio < 4.5 ? [`${node.className}: ${ratio.toFixed(2)}`] : [];
            }),
          };
        });

        expect(count).toBeGreaterThan(10);
        expect([...new Set(failures)], path).toEqual([]);
      }
    });
  }

  test('code is coloured without downloading an editor', async ({ page, request }) => {
    const html = await (await request.get('/')).text();
    expect(html).toContain('class="token');

    const scripts: string[] = [];
    page.on('request', sent => scripts.push(new URL(sent.url()).pathname));
    await page.goto('/', { waitUntil: 'networkidle' });

    expect(scripts.filter(path => path.includes('editor'))).toEqual([]);
  });
});
