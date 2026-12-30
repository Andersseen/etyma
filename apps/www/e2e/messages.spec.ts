import { expect, test } from '@playwright/test';

test.describe('messages', () => {
  test('renders plain and parameterised messages', async ({ page }) => {
    await page.goto('/es');

    await expect(page.getByTestId('lede')).toContainText('Etyma ofrece catálogos JSON');
    await expect(page.getByTestId('title')).toHaveText(
      'i18n tipado. SSR real. APIs limpias para Angular.',
    );
  });

  test('renders a message authored with defineMessages next to the JSON ones', async ({ page }) => {
    await page.goto('/uk');

    await expect(page.getByTestId('tagline')).toHaveText(
      'Типізована інтернаціоналізація для Angular, AnalogJS і Astro',
    );
  });

  test('chooses the plural category of the language on screen', async ({ page }) => {
    await page.goto('/uk/docs/messages');

    await expect(page.getByTestId('plural-one')).toHaveText('У вас 1 нове повідомлення');
    await expect(page.getByTestId('plural-few')).toHaveText('У вас 3 нові повідомлення');
    await expect(page.getByTestId('plural-many')).toHaveText('У вас 12 нових повідомлень');
  });

  test('has one plural category fewer in English, and picks correctly there too', async ({
    page,
  }) => {
    await page.goto('/docs/messages');

    await expect(page.getByTestId('plural-one')).toHaveText('You have 1 new message');
    await expect(page.getByTestId('plural-many')).toHaveText('You have 12 new messages');
  });

  test('resolves a select message', async ({ page }) => {
    await page.goto('/uk/docs/messages');

    await expect(page.getByTestId('select')).toHaveText('Ваше замовлення в дорозі');
  });

  test('formats a date in the language of the page', async ({ page }) => {
    await page.goto('/es/docs/messages');
    const spanish = await page.getByTestId('date').textContent();

    await page.goto('/uk/docs/messages');
    const ukrainian = await page.getByTestId('date').textContent();

    expect(spanish).toContain('2026');
    expect(ukrainian).toContain('2026');
    expect(spanish).not.toBe(ukrainian);
  });

  test('falls back to the source catalog for an untranslated key', async ({ page }) => {
    await page.goto('/uk/docs/messages');

    await expect(page.getByTestId('fallback')).toHaveText(
      'This sentence exists only in the source catalog, so Spanish and Ukrainian fall back to it.',
    );
  });

  test('formats a year without a thousands separator', async ({ page }) => {
    await page.goto('/docs');

    await expect(page.getByTestId('footer')).toHaveText(/MIT licensed\. \d{4}$/);
    await expect(page.getByTestId('footer')).not.toHaveText(/,/);
  });
});
