const TRANSLOCO = 'https://jsverse.gitbook.io/transloco';
const NGX_PLUGINS = 'https://ngx-translate.org/resources/plugins/';
const ANGULAR = 'https://angular.dev/guide/i18n';

/** The versions compared. The texts of the table are in `site-copy.ts`, one per language. */
export const COMPARED = ['Etyma 1.2', 'Transloco 8.4', 'ngx-translate 18.2', '$localize'] as const;

/**
 * Where each cell of the table can be checked, row by row and in the order of `COMPARED`.
 *
 * A cell with an address has the linked words between brackets; `comparison.spec.ts` checks it.
 */
export const COMPARISON_SOURCES: readonly (readonly (string | null)[])[] = [
  // An unknown key
  [
    null,
    'https://www.npmjs.com/package/@jsverse/transloco',
    'https://www.npmjs.com/package/@ngx-translate/core',
    `${ANGULAR}/prepare`,
  ],
  // Changing the language
  [
    null,
    `${TRANSLOCO}/core-concepts/language-api`,
    'https://ngx-translate.org/',
    `${ANGULAR}/deploy`,
  ],
  // One URL per language
  [null, `${TRANSLOCO}/llms.txt`, NGX_PLUGINS, `${ANGULAR}/deploy`],
  // Plurals
  [null, `${TRANSLOCO}/plugins-and-extensions/message-format`, NGX_PLUGINS, `${ANGULAR}/prepare`],
  // Server rendering
  [
    null,
    `${TRANSLOCO}/advanced-features/ssr-support`,
    'https://ngx-translate.org/recipes/ssr-and-prerender/',
    `${ANGULAR}/merge`,
  ],
  // Missing translations
  [
    null,
    `${TRANSLOCO}/developer-tools/keys-manager-tkm/keys-detective`,
    NGX_PLUGINS,
    `${ANGULAR}/merge`,
  ],
  // The oldest Angular
  [null, null, null, null],
];

/** The same, for the reasons not to choose Etyma. */
export const REASON_SOURCES: readonly (string | null)[] = [
  null,
  `${ANGULAR}/translation-files`,
  null,
  null,
  null,
];

export interface TextPart {
  readonly kind: 'text' | 'code' | 'link';
  readonly text: string;
}

/** Splits a text at its `code` and its [linked words]. */
export function textParts(text: string): readonly TextPart[] {
  return text
    .split(/(`[^`]+`|\[[^\]]+\])/)
    .filter(part => part !== '')
    .map(part =>
      part.startsWith('`')
        ? { kind: 'code', text: part.slice(1, -1) }
        : part.startsWith('[')
          ? { kind: 'link', text: part.slice(1, -1) }
          : { kind: 'text', text: part },
    );
}
