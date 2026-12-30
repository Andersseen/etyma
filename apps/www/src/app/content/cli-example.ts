import { I18N_PROJECT } from '../i18n/project';

/**
 * A command a reader can run, and what it prints: it finds the one message this site leaves
 * without a translation on purpose, to show the source fallback in the guide.
 *
 * `e2e/landing.spec.ts` copies the command from the page, runs it and compares the output.
 */
export const CLI_EXAMPLE = {
  command: [
    `npx @etyma/cli validate --remote "${I18N_PROJECT.remote}" \\`,
    `    --locales ${I18N_PROJECT.locales.join(',')} --source ${I18N_PROJECT.sourceLocale}`,
  ],
  output: [
    'ES',
    '',
    'ERROR catalog.missing-key',
    'docs.sourceOnly',
    '"docs.sourceOnly" exists in the source locale "en" but has no translation in "es".',
    '',
    'UK',
    '',
    'ERROR catalog.missing-key',
    'docs.sourceOnly',
    '"docs.sourceOnly" exists in the source locale "en" but has no translation in "uk".',
    '',
    '✗ 2 errors, 0 warnings',
  ],
} as const;
