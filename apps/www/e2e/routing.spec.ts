import { expect, test, type Page } from '@playwright/test';

const title = (page: Page) => page.getByTestId('title');
const switchLocale = async (page: Page, locale: string) => {
  await page.getByTestId('language-trigger').click();
  await page.getByTestId(`switch-${locale}`).click();
};

test.describe('direct visits', () => {
  test('the source locale is served from the root', async ({ page }) => {
    await page.goto('/');

    await expect(title(page)).toHaveText('Typed i18n. Real SSR. Clean Angular APIs.');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    expect(new URL(page.url()).pathname).toBe('/');
  });

  test('a Spanish URL renders Spanish', async ({ page }) => {
    await page.goto('/es');

    await expect(title(page)).toHaveText('i18n tipado. SSR real. APIs limpias para Angular.');
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  });

  test('a Ukrainian URL renders Ukrainian', async ({ page }) => {
    await page.goto('/uk');

    await expect(title(page)).toHaveText('Типізована i18n. Справжній SSR. Чисті Angular API.');
    await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
  });

  test('a deep localized URL renders in its own language', async ({ page }) => {
    await page.goto('/es/docs/angular');

    await expect(title(page)).toHaveText('Bindings Angular con signals y sin ceremonia runtime.');
    await expect(page.getByTestId('lede')).toContainText('Los componentes inyectan');
    await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  });

  test('a page is not mistaken for a locale', async ({ page }) => {
    await page.goto('/docs/angular');

    await expect(title(page)).toHaveText(
      'Signal-native Angular bindings without runtime ceremony.',
    );
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
});

test.describe('navigation', () => {
  test('header navigation is landing-focused', async ({ page }) => {
    await page.goto('/uk');

    await page.getByTestId('nav-workflow').click();

    await expect(page).toHaveURL('/uk#workflow');
    await expect(page.locator('#workflow')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
  });

  test('navigating deeper keeps the locale', async ({ page }) => {
    await page.goto('/es/docs');

    await page.getByTestId('docs-nav-angular').click();

    await expect(page).toHaveURL('/es/docs/angular');
    await expect(title(page)).toHaveText('Bindings Angular con signals y sin ceremonia runtime.');
  });

  test('the primary navigation stays on landing sections', async ({ page }) => {
    await page.goto('/uk');

    await expect(page.getByTestId('nav-features')).toHaveAttribute('href', '/uk#features');
    await expect(page.getByTestId('nav-workflow')).toHaveAttribute('href', '/uk#workflow');
    await expect(page.getByTestId('nav-packages')).toHaveAttribute('href', '/uk#packages');
  });
});

test.describe('switching language', () => {
  test('stays on the same logical page', async ({ page }) => {
    await page.goto('/es/docs/angular');

    await switchLocale(page, 'uk');

    await expect(page).toHaveURL('/uk/docs/angular');
    await expect(title(page)).toHaveText('Angular bindings на signals без runtime-церемонії.');
    await expect(page.locator('html')).toHaveAttribute('lang', 'uk');
  });

  test('drops the prefix when switching back to the source locale', async ({ page }) => {
    await page.goto('/uk/docs/angular');

    await switchLocale(page, 'en');

    await expect(page).toHaveURL('/docs/angular');
    await expect(title(page)).toHaveText(
      'Signal-native Angular bindings without runtime ceremony.',
    );
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  test('adds the prefix when leaving the source locale', async ({ page }) => {
    await page.goto('/docs');

    await switchLocale(page, 'es');

    await expect(page).toHaveURL('/es/docs');
    await expect(title(page)).toHaveText('Define i18n una vez y deja que la URL elija el idioma.');
  });

  test('preserves query strings and fragments when switching locale', async ({ page }) => {
    await page.goto('/es/docs?tab=api#example');

    await switchLocale(page, 'uk');

    await expect(page).toHaveURL('/uk/docs?tab=api#example');
    await expect(title(page)).toHaveText('Визнач i18n один раз і дай URL вибирати мову.');
  });

  test('switches between two secondary locales without losing the logical page', async ({
    page,
  }) => {
    await page.goto('/es/docs/analog');

    await switchLocale(page, 'uk');
    await expect(page).toHaveURL('/uk/docs/analog');
    await expect(title(page)).toHaveText('Маршрути, SEO і SSR AnalogJS навколо локалізованих URL.');

    await switchLocale(page, 'es');
    await expect(page).toHaveURL('/es/docs/analog');
    await expect(title(page)).toHaveText(
      'Rutas, SEO y SSR de AnalogJS alrededor de URLs localizadas.',
    );
  });

  test('marks the active language in the switcher', async ({ page }) => {
    await page.goto('/es');

    await page.getByTestId('language-trigger').click();

    await expect(page.getByTestId('switch-es')).toHaveAttribute('aria-current', 'true');
    await expect(page.getByTestId('switch-en')).not.toHaveAttribute('aria-current', 'true');
  });

  for (const place of ['.site-header', '.site-footer']) {
    test(`${place} links to this page in every language`, async ({ page, request }) => {
      // Already in the server's HTML, so they work without scripts.
      const html = await (await request.get('/es/docs/cli?tab=api')).text();
      expect(html).toContain('href="/uk/docs/cli?tab=api"');

      await page.goto('/es/docs/cli?tab=api#remote-mode');

      for (const [locale, href] of [
        ['en', '/docs/cli?tab=api#remote-mode'],
        ['es', '/es/docs/cli?tab=api#remote-mode'],
        ['uk', '/uk/docs/cli?tab=api#remote-mode'],
      ] as const) {
        const link = page.locator(place).locator(`a[hreflang="${locale}"]`);
        await expect(link).toHaveAttribute('href', href);
        await expect(link).toHaveAttribute('lang', locale);
      }
    });
  }

  test('the links follow a navigation', async ({ page }) => {
    await page.goto('/es/docs');
    await page.getByTestId('docs-nav-angular').click();

    await expect(page.locator('.site-footer a[hreflang="uk"]')).toHaveAttribute(
      'href',
      '/uk/docs/angular',
    );
  });

  test('the list of languages works with the keyboard', async ({ page }) => {
    await page.goto('/docs', { waitUntil: 'networkidle' });

    const trigger = page.getByTestId('language-trigger');
    const spanish = page.getByTestId('switch-es');
    await expect(spanish).toBeHidden();

    await trigger.press('Enter');
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(spanish).toBeVisible();

    await page.keyboard.press('Tab');
    await page.keyboard.press('Escape');
    await expect(spanish).toBeHidden();
    await expect(trigger).toBeFocused();

    await trigger.press('Enter');
    await expect(spanish).toBeVisible();
    await spanish.press('Enter');
    await expect(page).toHaveURL('/es/docs');
    await expect(spanish).toBeHidden();
  });
});
