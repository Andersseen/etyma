import Prism from 'prismjs';
import loadLanguages from 'prismjs/components/index.js';

loadLanguages(['bash', 'json', 'jsx', 'typescript', 'tsx']);

const GRAMMARS: Readonly<Record<string, string>> = {
  sh: 'bash',
  json: 'json',
  js: 'javascript',
  ts: 'typescript',
  html: 'markup',
};

const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function paint(code: string, grammar: string): string {
  const rules = Prism.languages[grammar];

  return rules === undefined ? escapeHtml(code) : Prism.highlight(code, rules, grammar);
}

/** The HTML of a code sample: its own text, with a `<span class="token …">` around each part. */
export function highlight(code: string, language: string): string {
  if (language === 'astro') {
    // Prism has no Astro grammar, but a component is TypeScript between fences, then JSX.
    const [, frontmatter = '', markup = code] =
      /^(---\n[\s\S]*?\n---\n)([\s\S]*)$/.exec(code) ?? [];

    return paint(frontmatter, 'typescript') + paint(markup, 'tsx');
  }

  return paint(code, GRAMMARS[language] ?? '');
}
