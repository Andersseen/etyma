export interface TypeExampleLine {
  readonly code: string;
  /** What TypeScript answers. `…` stands for the part of the message that is left out. */
  readonly error?: string;
}

/**
 * The mistakes the home page shows, as one file a reader can paste into a project.
 *
 * `type-example.spec.ts` compiles it: an error written here that TypeScript does not report, or
 * one it reports that is missing here, fails the build.
 */
export const TYPE_EXAMPLE: readonly TypeExampleLine[] = [
  { code: "import { injectI18n } from '@etyma/angular';" },
  { code: "import { defineI18n, defineMessages } from '@etyma/core';" },
  { code: '' },
  { code: 'const i18n = defineI18n({' },
  { code: "  locales: ['en']," },
  { code: "  sourceLocale: 'en'," },
  { code: '  source: defineMessages({' },
  { code: "    home: { title: 'Welcome' }," },
  { code: "    checkout: { total: 'Total: {$amount :number}' }," },
  { code: '  }),' },
  { code: '});' },
  { code: 'const { t } = injectI18n(i18n);' },
  { code: '' },
  { code: "t('checkout.total', { amount: 12 });" },
  {
    code: "t('checkout.total', { amuont: 12 });",
    error: "'amuont' does not exist in type … Did you mean to write 'amount'?",
  },
  {
    code: "t('checkout.total', { amount: new Date() });",
    error: "Type 'Date' is not assignable to type 'NumericMessageParam'.",
  },
  { code: "t('checkout.total');", error: 'Expected 2 arguments, but got 1.' },
  {
    code: "t('checkout.totl', { amount: 12 });",
    error: `Argument of type '"checkout.totl"' is not assignable to parameter of type '"home.title" | "checkout.total"'.`,
  },
];
