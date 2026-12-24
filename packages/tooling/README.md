# @etyma/tooling

Static validation for [Etyma](https://github.com/Andersseen/etyma) message catalogs: key
parity, MessageFormat 2 syntax, and the external variable contract between a source catalog
and its translations — as structured, machine-readable diagnostics.

> **Semver-stable public API.** The documented exports, diagnostic codes and generated contract
> format follow semantic versioning; see [what the stability promise covers](https://github.com/Andersseen/etyma/blob/main/V1.md).
> `@etyma/tooling` versions independently of the runtime packages — see
> [Versioning](#versioning) below.

## Why this is a separate package

`@etyma/tooling` is development tooling, not a runtime dependency. Nothing in it renders a
message, resolves a locale for a request, or belongs in an application bundle — an
application should never need to install it. It exists so a catalog can be validated **once**,
correctly, and reused by everything that wants to validate one:

```
@etyma/core
     ↑
@etyma/tooling
```

`@etyma/tooling` depends on `@etyma/core`. Core never depends on tooling, and neither
`@etyma/angular` nor `@etyma/analog` does either — enforced by ESLint (`no-restricted-imports`)
and by `pnpm package:check` reading the packed tarball's own `dependencies`, not just the
source tree.

At its centre is a **programmatic validation engine** with no filesystem or network access of
its own. Everything else calls that engine rather than
re-implementing catalog validation a second way:

| API                                                       | What it is                                                                                                                        |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `validateCatalogs()` (main entry)                         | The pure engine: catalog objects in, diagnostics out. No I/O, no `process`, no console.                                           |
| `analyzeMessageUsage()` (`@etyma/tooling/source`)         | Static JS/TS analysis: catalog keys + source text in, used, unreferenced and unknown keys out. In memory; parses with TypeScript. |
| `analyzeAstroMessageUsage()` (`@etyma/tooling/astro`)     | JS/TS plus Astro frontmatter and template expressions, in memory; parses `.astro` with Astro's compiler.                          |
| `analyzeAngularMessageUsage()` (`@etyma/tooling/angular`) | Combines JS/TS analysis with provable Angular component template references; parses with the optional Angular compiler peer.      |
| `etymaRemoteContract()` (`@etyma/tooling/vite`)           | Typed contract generation: remote **source** catalog → a committed TypeScript file of keys and each message's variables.          |
| `etymaCatalogReload()` (`@etyma/tooling/vite`)            | Dev server: a changed catalog invalidates the modules that import it, so typed keys are not stale until a restart.                |
| `etymaRemoteValidation()` (`@etyma/tooling/vite`)         | Build-time remote validation: **every** remote catalog → `validateCatalogs()` → the Vite build passes or fails.                   |
| `etymaCatalogSnapshot()` (`@etyma/tooling/vite`)          | Every remote catalog, downloaded during the build into the server bundle, for when the remote is slow or down.                    |
| [`etyma validate`](../cli) (`@etyma/cli`)                 | The same engine from a terminal or CI job, for a local directory or a remote URL template.                                        |
| [`etyma contract`](../cli) (`@etyma/cli`)                 | Typed contract generation for a local JSON source catalog, with the same functions `etymaRemoteContract` uses.                    |

## Install

```sh
pnpm add -D @etyma/tooling
```

A dev dependency: nothing here ships to a browser or a server.

## The shape of it

```ts
import { validateCatalogs } from '@etyma/tooling';
import en from './i18n/en.json';
import es from './i18n/es.json';
import uk from './i18n/uk.json';

const result = validateCatalogs({
  sourceLocale: 'en',
  catalogs: { en, es, uk },
});

if (!result.valid) {
  for (const diagnostic of result.diagnostics) {
    console.error(
      `${diagnostic.severity} ${diagnostic.code} [${diagnostic.locale}] ${diagnostic.key ?? ''} ${diagnostic.message}`,
    );
  }
  process.exitCode = 1;
}
```

Catalogs are plain nested objects — the same shape a `.json` file or `defineMessages()`
produces, not a pre-flattened `Map`. Message values may be strings, nested message objects,
or non-empty arrays of strings; an array's elements are checked as the keys they flatten to,
`steps.0`, `steps.1` and so on. Nothing here reads a file, spawns a process, or writes
to `stdout`; `console.log` and `process.exit` above are the caller's choice, not something
this package does on your behalf. That is deliberate: a CLI, a Vite plugin, an MCP tool and
Forge CMS's in-browser editor can all call `validateCatalogs` directly and decide for
themselves how to present the result.

### Validating one catalog on its own

`validateCatalog` is the narrower primitive underneath `validateCatalogs`: no source catalog,
no cross-catalog comparison, just "is this one catalog — its shape, and every message's
MessageFormat 2 syntax and data model — valid." It's what a single-file editor or a CMS field
validator wants while a translator is still typing, before there is a full locale set to
compare against.

```ts
import { validateCatalog } from '@etyma/tooling';

const result = validateCatalog({ locale: 'es', catalog: es });
```

## Diagnostics

Every problem is a `CatalogDiagnostic`, never a thrown exception and never just `false`:

```ts
interface CatalogDiagnostic {
  code: string; // stable, namespaced, machine-readable - see below
  severity: 'error' | 'warning';
  locale?: string;
  key?: string; // the dotted message key, when the diagnostic is about one message
  message: string; // for a human; wording may change between versions
}

interface CatalogValidationResult {
  valid: boolean; // true iff diagnostics contains no 'error'
  diagnostics: readonly CatalogDiagnostic[];
}
```

`diagnostics` is sorted deterministically — by `locale`, then `key`, then `code`, comparing
UTF-16 code units rather than collating by the host's locale — so the same catalogs always
produce the same array in the same order, on any machine. That matters for a CI gate, a
snapshot test, or anything that diffs two validation runs.

`code` and `severity` are the machine-readable contract: a code is never renamed or removed,
and never changes severity, within a major version. A minor version may add a code, so a
consumer that switches on `code` should treat one it does not know by its `severity`.
`message` is for a human and its wording may change in any release.

A single run collects every problem it finds rather than stopping at the first one: a catalog
with a missing key, an empty message and a syntax error in three different places produces
three diagnostics from one call.

### Diagnostic codes

| Code                                      | Severity | Meaning                                                                                                                                                                                                                                          |
| ----------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `config.no-source-locale`                 | error    | `sourceLocale` was not given.                                                                                                                                                                                                                    |
| `config.no-catalogs`                      | error    | `catalogs` was empty or not given.                                                                                                                                                                                                               |
| `config.source-catalog-missing`           | error    | `sourceLocale` has no entry in `catalogs`.                                                                                                                                                                                                       |
| `config.invalid-locale`                   | error    | A locale key is not a well-formed BCP 47 tag.                                                                                                                                                                                                    |
| `config.duplicate-locale`                 | error    | Two locale keys canonicalize to the same BCP 47 tag (e.g. `en-US` and `en-us`).                                                                                                                                                                  |
| `catalog.invalid-root`                    | error    | A catalog's root is not an object.                                                                                                                                                                                                               |
| `catalog.empty-key`                       | error    | A key is the empty string.                                                                                                                                                                                                                       |
| `catalog.dotted-key`                      | error    | A key contains a `.`, which would collide with nesting.                                                                                                                                                                                          |
| `catalog.duplicate-key`                   | error    | Two nodes flatten to the same dotted path. Kept for completeness with `@etyma/core`'s catalog walk; unreachable from a plain JS object or parsed JSON, since a key may not contain `.` and an object cannot repeat a property name at one level. |
| `catalog.invalid-leaf`                    | error    | A value where a message was expected is `null`, a boolean, a number or `undefined`; or an array element is not a string (an object, a nested array, a sparse-array hole). Keyed by the element's own index, e.g. `steps.1`.                      |
| `catalog.empty-array`                     | error    | An array has no elements, so it would contribute no key at all. Keyed by the array, e.g. `steps`.                                                                                                                                                |
| `catalog.missing-key`                     | error    | A key the source catalog has is missing from this locale.                                                                                                                                                                                        |
| `catalog.extra-key`                       | error    | A key this locale has does not exist in the source catalog.                                                                                                                                                                                      |
| `message.empty`                           | error    | A message is `""`.                                                                                                                                                                                                                               |
| `message.whitespace-only`                 | error    | A message is non-empty but contains only whitespace.                                                                                                                                                                                             |
| `message.invalid-syntax`                  | error    | A message is not valid MessageFormat 2 syntax.                                                                                                                                                                                                   |
| `message.mf2-key-mismatch`                | error    | A variant's key count does not match the selector count.                                                                                                                                                                                         |
| `message.mf2-missing-fallback`            | error    | No variant matches every input (no all-catch-all variant).                                                                                                                                                                                       |
| `message.mf2-missing-selector-annotation` | error    | A selector variable has no function annotation to select on.                                                                                                                                                                                     |
| `message.mf2-duplicate-declaration`       | error    | The same variable is declared more than once.                                                                                                                                                                                                    |
| `message.mf2-duplicate-variant`           | error    | Two variants declare the same keys.                                                                                                                                                                                                              |
| `message.missing-variable`                | error    | An external variable the source message uses is missing from this translation.                                                                                                                                                                   |
| `message.extra-variable`                  | error    | An external variable this translation uses does not exist in the source message.                                                                                                                                                                 |
| `message.variable-function-mismatch`      | warning  | A shared variable's `:function` annotation differs between source and translation (best-effort — see below).                                                                                                                                     |

Codes never carry a dynamic value (a locale or a key goes in its own field); `message` is for
a human and its wording is not part of the stable contract, only `code` is.

## Checks implemented

- **Key parity.** The source catalog is the contract. A translation missing a key, or
  carrying one the source doesn't have, is an error — reused from `@etyma/core`'s own
  `walkMessageSource`, the same tree-walk `flattenMessages` builds a runtime catalog from,
  used here in a form that collects every problem instead of stopping at the first.
- **Catalog shape.** Every leaf must be a string, or a non-empty array of strings; every key
  must be non-empty and dot-free. An array is compared element by element, as indexed keys:
  a translation one element short is a `catalog.missing-key` for the last index, one element
  long a `catalog.extra-key`, and variable parity is checked per element.
- **Empty and whitespace-only messages**, in every locale including the source.
- **MessageFormat 2 syntax and data model**, through the `messageformat` reference
  implementation `@etyma/core` formats messages with — the same parser, not a second one.
  Syntax errors (`message.invalid-syntax`) and the five data-model errors the specification
  defines (variant key mismatch, missing fallback, missing selector annotation, duplicate
  declaration, duplicate variant) are both covered.
- **External variable parity**, read from the parsed message's real variable set (declarations
  and selectors included, not only `{$placeholder}` interpolation) rather than a regex. A
  variable the source message needs that a translation doesn't supply, or one a translation
  invents that the source never had, is an error.
- **Plural and select structure**, validated per message through the same reference
  implementation — never by comparing plural branch labels between locales. Ukrainian
  legitimately needs `one` / `few` / `many` / `other`; English needs `one` / `other`. This
  package checks that each message's own variants are internally consistent, never that two
  locales chose the same category set.
- **Locale identifiers**, checked for being well-formed BCP 47 tags via `Intl`, plus
  detecting two locale keys that canonicalize to the same tag.
- **Configuration mistakes** — no source locale, no catalogs, a source locale absent from the
  catalog map — become diagnostics, not thrown exceptions.

### Variable function parity (best-effort)

`message.variable-function-mismatch` compares the `:function` directly annotating a shared
variable — e.g. source `{$count :number}` against a translation's bare `{$count}`, or against
`{$count :string}`. It is read from the real parsed structure (via the library's own `visit`),
never a regex, and it is a **warning**, not an error: MessageFormat 2 does not require two
locales to annotate a variable identically.

It is deliberately narrow. When a variable is annotated with more than one distinct function
within the same message — legal MF2, e.g. one function in a `.local` and a different one used
directly — the comparison is skipped for that variable in that message rather than guessing
which annotation is "the" type. Correct narrow validation beats confident wrong validation;
see [Limitations](#limitations).

## Generating a message contract

A message contract is a source catalog's keys and each message's MessageFormat 2 variable
names, as a `defineMessageContract` module — never its text. `defineRemoteI18n` (in
`@etyma/core`) needs one, since TypeScript cannot infer keys from JSON fetched only at
runtime; `defineI18n` takes one optionally, to type `t()` params for a `.json` source whose
messages TypeScript only knows as `string`. The same module serves both. `@etyma/tooling`
builds it with three pure functions, exported from the main entry point; `etymaRemoteContract`
runs them for a remote catalog during a Vite build, and [`etyma contract`](../cli) for a local
file from a terminal or script.

These functions, like `validateCatalogs`, are a deliberate **advanced** API: what a custom
build step, an editor extension or a CMS adapter calls to produce the same artifact the CLI
and the Vite plugin do, without spawning either. Most applications never import them.

```ts
import { extractContractKeys, extractContractParams, renderContractModule } from '@etyma/tooling';

const keys = extractContractKeys(sourceCatalog); // sorted dotted keys
const { variables, functions } = extractContractParams(sourceCatalog);
// variables: { total: ['count'], welcome: ['name'], … }
// functions: { total: { count: ['number'] }, … }
const moduleSource = renderContractModule({ keys, variables, functions });
// or, in one line: renderContractModule({ keys, ...extractContractParams(sourceCatalog) })
```

`extractContractParams` parses each message once and returns both halves;
`extractContractVariables(source, options?)` is still there, returning only `variables`.

`extractContractKeys` reuses `@etyma/core`'s own `flattenMessages` rather than a second
catalog walker, so a malformed catalog is rejected exactly as `defineI18n` rejects it.
`extractContractParams` reads each message's external variables with the `messageformat`
parser — the same analysis variable parity uses — and lists only messages that have any. A
message that is not valid MessageFormat 2 syntax has no knowable variables, so it is never
guessed at: by default it gets no entry and keeps untyped params — `etymaRemoteContract` does
this, and leaves the syntax error to `etymaRemoteValidation`. `extractContractVariables(source,
{ strict: true })` (or `extractContractParams`) throws instead, naming every such key;
`etyma contract` uses it.

`functions` records, for each variable, the functions the caller's value reaches, by raw name
— evidence, not a verdict. An annotated `.input` declaration is its variable's only evidence,
since later uses see the declaration's resolved value. A variable used only bare, or only as an
option value, has no entry. `@etyma/core` decides what the names prove: built-in numeric and
date/time functions narrow the param; `:string`, custom functions and disagreeing annotations
leave it `MessageParamValue`. Only the source catalog is read, so a translation's annotations
never change the contract.

With variables, the generated module types `t()`'s params as well as its keys:

```ts
export default defineMessageContract({
  keys: ['footer.rights', 'nav.docs', 'welcome'],
  variables: { 'footer.rights': ['author', 'year'], welcome: ['name'] },
  functions: { 'footer.rights': { year: ['number'] } },
});
```

so `t('welcome')` without `{ name }` is a compile error, and `year` takes a
`NumericMessageParam` (`number | bigint | string`), exactly as for a `defineMessages()` source.
`author`, with no function listed, accepts any `MessageParamValue`.
`renderContractModule` is byte-stable for a given input — no timestamp, no random id, no
machine-specific path — so the file it produces is safe to commit and diffs only when the
source catalog's keys, variables or annotations actually change. A field with nothing in it
— no variables, no functions — is left out of the module, as is an empty list, which
`defineMessageContract` would reject.

**Contracts from before 0.5** passed `keys`, `variables` and `functions` as three positional
arguments. `defineMessageContract` now takes one object with those fields, so a later kind of
metadata is one more optional field rather than a fourth argument. Regenerate an old contract
— `etyma contract` for a local source, the next `vite dev` or `vite build` for
`etymaRemoteContract` — rather than editing it; `etyma contract --check` reports one that has
not been regenerated yet.

### `@etyma/tooling/vite`

A separate subpath, not part of the main entry point: it is the one place in this package
that touches the filesystem or the network, so it stays out of the browser-and-edge-safe rest
of `@etyma/tooling` and out of any bundle that only imports `@etyma/tooling` itself. Its
plugins are plain objects typed structurally, so `@etyma/tooling` has no dependency or peer
dependency on `vite` — or on Astro, whose `vite.plugins` accepts them unchanged.

```ts
// vite.config.ts
import { etymaRemoteContract } from '@etyma/tooling/vite';

export default defineConfig({
  plugins: [
    etymaRemoteContract({
      source: 'https://cdn.example.com/i18n/en.json',
      output: 'src/app/i18n/contract.generated.ts',
    }),
  ],
});
```

Runs once per `vite dev` server start and once per `vite build`, before anything else needs
the generated file. "Once" means **once per plugin instance**: Astro runs several Vite passes
per `astro build` with the same plugin objects, and they all share the first pass's result —
one fetch (or one `load()` call), one warning, one write at most. A failure is shared the
same way, so every pass of that build reports the same error rather than fetching again; the
next build or dev-server start creates a new instance and tries again. A custom `load` follows
the same schedule, so one that reads local state sees it once per start, not on every change.

If the source is unreachable and `output` does not already exist, it
throws — a build should fail loudly, not silently widen every translation key to `string`. If
`output` already holds a previously generated contract, a failed fetch falls back to it with a
`console.warn` instead of failing the build: the file already in the branch is, by
construction, the last one known to work.

`source` accepts a URL, fetched with the platform `fetch`; `load` accepts a function instead,
for a catalog that isn't behind a plain HTTP GET. Either way, **commit the generated file.**
The TypeScript and Angular language services resolve types from disk when an editor opens a
project, before any dev server has run — a gitignored contract means a fresh checkout shows
broken types until someone remembers to run `vite dev` once. Since generation is
deterministic, committing it costs nothing but a reviewable diff on the rare change, and
buys a working editor on the first checkout.

## Analysing message usage in source

`@etyma/tooling/source` answers a question the catalog APIs cannot: **which messages does
application code actually reference?** Give it the catalog's keys and JavaScript or
TypeScript source text, and it returns plain data.

```ts
import { analyzeMessageUsage } from '@etyma/tooling/source';

const result = analyzeMessageUsage({
  keys: ['nav.home', 'nav.docs'],
  files: [
    {
      path: 'src/app/nav.ts',
      source: `
        import { injectT } from '@etyma/angular';

        const t = injectT(i18n);
        t('nav.home');
        t('nav.typo');
        t(sectionKey);
      `,
    },
  ],
});

result.used; // ['nav.home']
result.unreferenced; // ['nav.docs']
result.diagnostics;
// [
//   { code: 'source.unknown-key', severity: 'error', path: 'src/app/nav.ts',
//     line: 6, column: 11, key: 'nav.typo', message: '…' },
//   { code: 'source.dynamic-key', severity: 'warning', path: 'src/app/nav.ts',
//     line: 7, column: 11, message: '…' },
// ]
```

It is a separate subpath because it parses with the TypeScript compiler's parser, which
`import { validateCatalogs } from '@etyma/tooling'` must never load — `pnpm package:check`
proves the main entry reaches neither. `typescript` is a runtime dependency of this package
for that reason; it is development tooling, so install size is not the concern, and nothing
loads it until `./source` is imported. The API itself stays pure: no filesystem, glob,
network, `process` or `console`. `path` is a label echoed on diagnostics, never opened, so a
CLI, an editor or a CMS supplies the files and this supplies the analysis. Only syntax is
read — no `tsconfig`, type checker, filesystem module resolution or execution. The analyzer
builds a small in-memory index over the supplied paths for relative imports.

### The result

- **`used`** — catalog keys referenced by a string literal in a recognised Etyma call.
  Sorted, each key once however many times it appears.
- **`unreferenced`** — catalog keys the analysis did **not** see referenced. These are
  _candidates_, not proof: the analysis is deliberately conservative (see below), so a key
  used through unsupported wrappers, props or dynamic keys lands here. Never delete a key on this list
  without looking. It is never reported as an error.
- **`diagnostics`** — sorted by path, line, column, code, key, then message. `line` and
  `column` are 1-based (`column` in UTF-16 code units) and point at the key argument.

| `code`                    | `severity` | Meaning                                                                                     |
| ------------------------- | ---------- | ------------------------------------------------------------------------------------------- |
| `source.unknown-key`      | `error`    | A recognised call passes a literal key the catalog does not define. `key` holds it.         |
| `source.dynamic-key`      | `warning`  | A recognised call passes something that is not a string literal. Legal; just not checkable. |
| `source.parse-error`      | `error`    | The file has a syntax error. The file is still analysed as far as the parser recovers.      |
| `source.template-missing` | `error`    | A recognized Angular component references an external template not supplied in `files`.     |

Source diagnostics are their own type, `SourceDiagnostic`, because they locate a finding by
`path`, `line` and `column` where a `CatalogDiagnostic` uses `locale` and `key`; they share
`DiagnosticSeverity`. `message` is for a human and may change wording between versions —
including a parse error's, which paraphrases the parser — so switch on `code`. Syntax errors
never throw: one malformed file produces a finding and the other files are still analysed.

The result does not depend on the order of `keys` or `files`. Duplicate keys collapse.

### Suggestions for unknown keys

When a `source.unknown-key` finding is close to a catalog key, the diagnostic also carries
`suggestions`, up to three catalog keys, best first:

```ts
// catalog: nav.home, nav.docs — source: t('nav.docz')
{ code: 'source.unknown-key', severity: 'error', key: 'nav.docz',
  suggestions: ['nav.docs'], message: '…' }
```

Suggestions are optional, best-effort and conservative. They are deterministic (independent
of `keys` order, host locale and platform) and rank by edit distance with adjacent
transpositions, a shared namespace and case-only differences counting in a key's favour; short
keys (five characters or fewer) only match case-insensitively. A missing `suggestions` field
means "no confident guess", not a weaker finding: the key is still unknown, the severity is
still `error`, and the CLI still exits `1`. A suggested key is advice only. It is never counted
as `used`, and the source is never rewritten. Only `source.unknown-key` carries suggestions.

### Astro source analysis

`@etyma/tooling/astro` is the opt-in Astro frontend. It analyzes ordinary JS/TS files with
the same syntax engine and `.astro` files with Astro's public compiler parser:

```ts
import { analyzeAstroMessageUsage } from '@etyma/tooling/astro';

const result = await analyzeAstroMessageUsage({
  keys: ['home.title', 'actions.save'],
  files: [
    {
      path: 'src/pages/index.astro',
      source: `---
import { createAstroI18n } from '@etyma/astro';
const etyma = await createAstroI18n(Astro, i18n);
const title = etyma.t('home.title');
---
<h1>{etyma.t('home.title')}</h1>
<button aria-label={etyma.parts('actions.save')} />`,
    },
  ],
});
```

The API is async because the public Astro parser is async. It takes in-memory strings and
does not read files, inspect `cwd`, load Astro configuration or start a build. Importing this
subpath alone loads the parser; the main tooling and the `source` and `angular` subpaths stay
independent. Astro 6 provides `@astrojs/compiler` `^4`; Astro 7 provides
`@astrojs/compiler-rs` `^0.5`. Both are optional peers; install Astro or its matching parser
when running this frontend.

Both frontmatter and parsed template expressions, including attributes, use the ordinary
source engine's provenance rules. A call counts when the binding comes from a canonical Etyma
factory or a supported project-local wrapper whose implementation proves that provenance.
Import aliases and namespace imports,
`etyma.t()`, `etyma.parts()`, a simple `const t = etyma.t` alias, and direct destructuring of
`t`/`parts` are recognized. Static string and no-substitution template literal keys are
checked; other key expressions produce the same `source.dynamic-key` warning. Unknown static
keys produce `source.unknown-key` errors.

This remains conservative: only trivial wrappers in supplied source files and relative
imports are followed. Props (including `Astro.props`), cross-component flow and general
dataflow are not followed. A local variable
named `etyma` or `t` without proven factory provenance is ignored. Unreferenced keys combine
JS/TS and Astro usages and remain candidates rather than deletion advice. `has()` is not
counted because the shared engine treats it as a key probe, not a rendered message.

### Angular component templates

`@etyma/tooling/angular` is a separate, pure in-memory frontend. It accepts the same `SourceFile`
shape and `MessageUsageAnalysis` result as the source subpath; `.html` strings are supplied by
the caller alongside TS/JS strings:

```ts
import { analyzeAngularMessageUsage } from '@etyma/tooling/angular';

const result = analyzeAngularMessageUsage({
  keys: ['nav.home', 'nav.docs'],
  files: [
    {
      path: 'src/nav.ts',
      source: `import { Component } from '@angular/core';
import { injectT } from '@etyma/angular';
@Component({ templateUrl: './nav.html' })
export class Nav { readonly t = injectT(definition); }`,
    },
    { path: 'src/nav.html', source: `{{ t('nav.home') }}` },
  ],
});
```

It recognizes `@Component` only through an import binding from `@angular/core` (including
aliases and namespace imports). It analyzes static inline `template` strings and in-memory
`templateUrl` files associated with those components. A template call is attributed only when
the component class proves the binding through a field initialized by `injectT()` or
`injectI18n()`, including imported aliases, or a simple `readonly t = this.i18n.t` field
derived from an `injectI18n()` field. `i18n.t()` and `i18n.parts()` are recognized.

Simple project-local wrappers such as `injectAppI18n()` are followed when their implementation
proves the canonical factory call. Arbitrary field/data flow, translation pipes and unowned
HTML are intentionally not analyzed. Escaped inline string literals are skipped when
source offsets cannot be mapped exactly. Dynamic keys use `source.dynamic-key`; unknown literal
keys use `source.unknown-key`. Template syntax errors use `source.parse-error`, and an absent
statically referenced external template uses `source.template-missing`. Locations in external
HTML point into that file; ordinary inline template strings map back into the component `.ts`.
The result's `used`, `unreferenced` and `diagnostics` are finalized by the same algorithm as the
JS/TS analyzer.

The subpath alone imports `@angular/compiler`. It is an optional peer dependency with range
`^21.0.0 || ^22.0.0`; the main tooling entry and `@etyma/tooling/source` do not load it. Install
the compiler version matching the Angular application when using this API. No filesystem,
glob, compiler program, type checker, `tsconfig` discovery or code execution is used.

### What is recognised

A call counts only when it provably goes through an Etyma translator, found by following
**import bindings**, not names:

| Import                                | Recognised uses                                                          |
| ------------------------------------- | ------------------------------------------------------------------------ |
| `injectT` from `@etyma/angular`       | `const t = injectT(d); t('key')`, also as a class field: `this.t('key')` |
| `injectI18n` from `@etyma/angular`    | `i18n.t('key')`, `i18n.parts('key')`, `injectI18n(d).t('key')`           |
| `createAstroI18n` from `@etyma/astro` | `(await createAstroI18n(Astro, d)).t('key')`, through a variable too     |
| `createTranslator` from `@etyma/core` | `translator.translate('key')`, `translator.translateToParts('key')`      |

Aliases (`import { injectT as useT }`) and namespace imports (`import * as etyma from …`) work.
Also followed: `const` variables, destructured members (`const { t } = i18n`), `i18n.t` taken
as a value, instance class fields (including `#private` ones) read through `this`,
`i18n?.t(…)` and `i18n.t?.(…)`. Local declarations shadow outer ones, so a parameter named
`t` is not the module's `t`.

A key is **static** when the argument is `'…'`, `"…"` or a template literal without
substitutions, optionally wrapped in syntax that cannot change the value — parentheses,
`as`, `satisfies`, `<T>` and `!`. Anything else — `t(key)`, `t(prefix + '.x')`,
``t(`docs.${s}`)``, `t(getKey())`, even `t(KEY)` for a `const KEY = '…'` — is **dynamic** and is
reported as such, never guessed. Only the first argument is read: whether params are right is
the type system's job.

Files are parsed by extension — `.ts`, `.tsx`, `.mts`, `.cts`, `.js`, `.jsx`, `.mjs`, `.cjs` —
and anything else as TypeScript. Do not pass templates.

### Conservative provenance limits

Preferring a missed usage to a wrongly attributed one, it does **not** cover:

- **Templates, in this subpath.** `@etyma/tooling/source` reads only JavaScript and TypeScript,
  so through it alone a key used only in an Angular template or an Astro file is `unreferenced`.
  Those are covered by the separate [`/angular`](#angular-component-templates) and
  [`/astro`](#astro-source-analysis) frontends; any other template language is not.
- **General data flow.** Conditional or mutable wrappers, a translator passed as a prop or
  parameter (`function view({ t })`), constructor parameter properties, `inject(EtymaI18n)`,
  `require()` and dynamic `import()` are not followed.
- `has()` on a translator probes a key without rendering it, so it is not counted as a use.
- Hardcoded-copy detection, source-message extraction, route analysis and param checking are
  not part of this analysis.

Project-local provenance follows only trivial wrappers that directly return a proven Etyma
factory result, direct exported values, and named imports through supplied relative modules.
It supports extensionless and explicit extensions, index files, and `.js` to `.ts` (also
`.mjs` to `.mts`, `.cjs` to `.cts`) source mappings when resolution is unambiguous. It does
not follow `tsconfig`/Vite aliases, npm or workspace aliases, or general re-export barrels.
Arrow and function wrappers can be synchronous or async, including a single returned
expression/statement. Named import aliases, namespace imports and default imports from a
supported default export are followed. An excluded or missing file is unavailable, and when
multiple supplied paths match a request the import remains unresolved. In all cases
`unreferenced` remains a review list, never deletion advice.

## Validating remote catalogs during a Vite build

`etymaRemoteContract` reads the source catalog's keys, variable names and the functions those variables reach, and nothing else. `etymaRemoteValidation`
checks everything else a remote project ships: it fetches **every** locale's catalog and hands
them, unchanged, to `validateCatalogs()` — so key parity, MessageFormat 2, variable parity and
locale identifiers are judged by exactly the engine documented above, and a broken production
catalog fails `vite build` instead of reaching users.

```ts
// vite.config.ts - or `vite.plugins` in astro.config.mjs
import { etymaRemoteContract, etymaRemoteValidation } from '@etyma/tooling/vite';

export default defineConfig({
  plugins: [
    // remote source catalog -> typed key contract (writes one file)
    etymaRemoteContract({
      source: 'https://cdn.example.com/i18n/en.json',
      output: 'src/app/i18n/contract.generated.ts',
    }),
    // source + translated catalogs -> correctness diagnostics (writes nothing)
    etymaRemoteValidation({
      remote: 'https://cdn.example.com/i18n/{locale}.json',
      locales: ['en', 'es', 'uk'],
      sourceLocale: 'en',
    }),
  ],
});
```

| Option         | Type                | Meaning                                                                                         |
| -------------- | ------------------- | ----------------------------------------------------------------------------------------------- |
| `remote`       | `string`            | URL template; `{locale}` is replaced (percent-encoded) with each locale. Public `http(s)` only. |
| `locales`      | `readonly string[]` | Every locale to fetch and validate, the source included. An array, not `'en,es,uk'`.            |
| `sourceLocale` | `string`            | The contract every other locale is measured against. Must be one of `locales`.                  |
| `timeout`      | `number`            | Per-request timeout in milliseconds, including a body that stalls after the headers. `10_000`.  |

**Configuration is checked when the plugin is created**, before any request: `{locale}` must
be present, `locales` must be a non-empty array without repeated entries and include
`sourceLocale`, every resolved URL must be `http:` or `https:` without embedded credentials,
and `timeout` must be a whole number of milliseconds. A bad configuration throws while Vite
loads its config. Whether a locale is a well-formed BCP 47 tag, or collides with another once
canonicalized, is left to `validateCatalogs()` (`config.invalid-locale`,
`config.duplicate-locale`) — there is no second locale validator here.

**Fetching.** Every locale is requested concurrently with the platform `fetch` — no HTTP
client dependency — each with its own `AbortSignal.timeout`. Responses are only ever parsed as
JSON data: never evaluated, never written to disk. Output is ordered by locale, never by which
request finished first.

**During `vite build`** (and `astro build`) the build fails with one error when:

- a catalog cannot be obtained — network error, timeout, HTTP error status, or a body that is
  not JSON. The error names each failed locale, its URL and the reason, never the response
  body; nothing is validated from a partial set.
- `validateCatalogs()` returns any `error` diagnostic. Every diagnostic is listed, grouped by
  locale in the engine's own deterministic order, with its existing `code`, key and message:

```
[etyma] remote catalog validation failed: 2 errors

  ES  https://cdn.example.com/i18n/es.json
    error message.missing-variable  footer.rights
      Variable "year" is used in the source message but missing from the "es" translation.

  UK  https://cdn.example.com/i18n/uk.json
    error catalog.missing-key  nav.docs
      "nav.docs" exists in the source locale "en" but has no translation in "uk".
```

Warnings alone (`message.variable-function-mismatch`) do not fail the build; they are printed
through Vite's logger. A valid run prints one line.

**During `vite dev`** (and `astro dev`) validation runs once when the server starts, and the
same report is logged as a **warning** instead: a translator's in-progress mistake or an
offline laptop should not stop local development, and the build still refuses to ship it.
Nothing is polled or watched — an HTTP source cannot send Vite a file-change event — so a
catalog that changes remotely is picked up on the next server start or restart.

Validation runs **once per plugin instance**: Astro runs several Vite passes per build with the
same plugin objects, and they share one result. Whether that result fails a pass is still
decided per pass, so a `serve`-mode pass that only warned (Astro's content sync, for example)
never lets the real build through.

**Keep the two plugins pointed at the same logical source catalog.** Their options are not
coupled: `etymaRemoteContract` could generate keys from one URL while `etymaRemoteValidation`
validates against another, and neither can detect that. Deriving both from one project
constant, as in the
[recommended setup below](#recommended-setup-for-a-remote-catalog-project), rules that out.
With both enabled, the source catalog
is also fetched twice per build — once by each plugin. That is accepted deliberately for now:
sharing it would mean coupling the two plugins' lifecycles or a process-wide cache, for one
request.

No authentication (headers, tokens, cookies) is supported yet, and credentials in the URL are
rejected. Do not put secrets in the query string either: the URL is printed in errors.
Outside a Vite build, [`etyma validate --remote`](../cli) runs the same check from CI.

## A copy of the remote catalogs in the server bundle

`etymaCatalogSnapshot` downloads every catalog during `vite build` and compiles them into the
server bundle, as the default export of `@etyma/tooling/catalogs`. It is what
`createHttpMessageLoader`'s `fallback` expects: the texts a server uses before it has reached
the remote, and while the remote is down.

```ts
// vite.config.ts
import { etymaCatalogSnapshot } from '@etyma/tooling/vite';

plugins: [
  etymaCatalogSnapshot({ remote: I18N_PROJECT.remote, locales: I18N_PROJECT.locales }),
],
```

```ts
// src/i18n/i18n.ts
import fallback from '@etyma/tooling/catalogs';

const load = createHttpMessageLoader(catalogUrl, undefined, { cache: {}, fallback });
```

| Option    | Type                | Meaning                                                            |
| --------- | ------------------- | ------------------------------------------------------------------ |
| `remote`  | `string`            | URL template containing `{locale}`, as in `etymaRemoteValidation`. |
| `locales` | `readonly string[]` | Every locale to download, the source locale included.              |
| `timeout` | `number`            | Per-request timeout in milliseconds. Defaults to `10000`.          |

- **The browser never receives the copy.** In the client bundle, in the dev server and without
  the plugin, the module is empty.
- **A catalog that cannot be downloaded fails the build**, rather than ship a server with no
  safety net.
- **Nothing is written to your repository.** Each build carries the catalogs of that moment.

What the cache and the fallback do at runtime is in the
[`@etyma/core` README](../core#remote-catalogs-on-a-server).

## Recommended setup for a remote-catalog project

A remote-catalog project states the same three facts to three consumers — the runtime
(`defineRemoteI18n`), contract generation (`etymaRemoteContract`) and build-time validation
(`etymaRemoteValidation`):

- the locales it publishes,
- its source locale,
- where each locale's catalog lives.

That does not need an Etyma config file. An ordinary module in your application can own the
three values, and every consumer can read them from it:

```ts
// src/i18n/project.ts
export const I18N_PROJECT = {
  locales: ['en', 'es', 'uk'],
  sourceLocale: 'en',
  remote: 'https://cdn.example.com/i18n/{locale}.json',
} as const;

export const catalogUrl = (locale: string): string =>
  I18N_PROJECT.remote.replace('{locale}', locale);
```

Keep this module free of imports. Your Vite config loads it before anything is built, so it
must not import the generated contract, application code or a framework runtime.

**Runtime.** `as const` keeps `locales` a literal tuple, so `sourceLocale` is checked against
it and `loaders` must name every locale — leaving one out does not compile:

```ts
// src/i18n/i18n.ts
import { createHttpMessageLoader, defineRemoteI18n } from '@etyma/core';
import contract from './contract.generated';
import { catalogUrl, I18N_PROJECT } from './project';

const load = createHttpMessageLoader(catalogUrl);

export const i18n = defineRemoteI18n({
  locales: I18N_PROJECT.locales,
  sourceLocale: I18N_PROJECT.sourceLocale,
  contract,
  loaders: { en: load, es: load, uk: load },
});
```

**Vite.** The contract's source URL is derived from the same template and source locale that
validation uses, so the two plugins cannot drift apart:

```ts
// vite.config.ts
import { etymaRemoteContract, etymaRemoteValidation } from '@etyma/tooling/vite';
import { catalogUrl, I18N_PROJECT } from './src/i18n/project';

export default defineConfig({
  plugins: [
    etymaRemoteContract({
      source: catalogUrl(I18N_PROJECT.sourceLocale),
      output: 'src/i18n/contract.generated.ts',
    }),
    etymaRemoteValidation({
      remote: I18N_PROJECT.remote,
      locales: I18N_PROJECT.locales,
      sourceLocale: I18N_PROJECT.sourceLocale,
    }),
  ],
});
```

### Framework routing is a separate thing

`I18N_PROJECT` describes catalogs. Your framework's routing configuration describes URLs. They
overlap, but they do not have the same shape, so do not merge them into one object. In Astro,
for example, a locale's route path does not have to be its language code:

```js
// astro.config.mjs
import { defineConfig } from 'astro/config';
import { etymaRemoteContract, etymaRemoteValidation } from '@etyma/tooling/vite';
import { catalogUrl, I18N_PROJECT } from './src/i18n/project.ts';

export default defineConfig({
  i18n: {
    defaultLocale: 'en', // the route of I18N_PROJECT.sourceLocale
    locales: ['en', 'es', { path: 'ua', codes: ['uk'] }], // route "ua", language "uk"
  },
  vite: {
    plugins: [
      etymaRemoteContract({
        source: catalogUrl(I18N_PROJECT.sourceLocale),
        output: './src/i18n/contract.generated.ts',
      }),
      etymaRemoteValidation({
        remote: I18N_PROJECT.remote,
        locales: I18N_PROJECT.locales,
        sourceLocale: I18N_PROJECT.sourceLocale,
      }),
    ],
  },
});
```

Catalogs and Etyma only ever see `uk`; only Astro's router sees `ua`. The one invariant
between the two is that Astro's `defaultLocale` is the route of Etyma's `sourceLocale`:
`@etyma/astro` requires the source locale to be served from the unprefixed route and throws if
it is served from a prefixed one (see the [`@etyma/astro` README](../astro#readme)).
`defaultLocale` names a route, not a language code. It equals `sourceLocale` whenever that
locale's route path is its own code, as with `en` here. A source locale served under a different
path would need that path, for example `defaultLocale: 'ua'` for a `uk` source. So write it
out rather than assigning `I18N_PROJECT.sourceLocale` to it.

### What still repeats: the CLI

`etyma validate --remote` is a separate process that cannot import your TypeScript module, so
it still takes the same values as arguments:

```json
{
  "scripts": {
    "i18n:check": "etyma validate --remote \"https://cdn.example.com/i18n/{locale}.json\" --locales en,es,uk --source en"
  }
}
```

That is the one place the values are written twice, and it is accepted for now. A project
that validates during `vite build` may not need the CLI at all. One that also runs it in CI,
for example on a schedule to catch catalog changes made between deploys, keeps this script
next to `project.ts`.

Etyma has no project configuration file, no config discovery, and no config-aware CLI or Vite
wrapper. A shared project configuration may be worth adding if several real projects show that
their CLI and build tooling need to read the same settings automatically. Until then, the
module above is the recommended pattern.

## Limitations

Deliberately not implemented yet:

- **No filesystem or network access of its own beyond `@etyma/tooling/vite`.** The main entry
  point, and `@etyma/tooling/source`, operate only on values already in memory; `@etyma/tooling/vite` is the one
  deliberate, scoped exception — `etymaRemoteContract` reads and writes exactly one file and
  fetches one catalog, `etymaRemoteValidation` and `etymaCatalogSnapshot` fetch catalogs and write nothing. Directory
  discovery, `*.json` reading and writing a local contract live in [`@etyma/cli`](../cli),
  which builds on this engine
  rather than duplicating it. A future MCP
  tool and Forge CMS integration are meant to do the same.
- **No project configuration file.** No `etyma.config.ts` or config discovery; see the
  [recommended setup](#recommended-setup-for-a-remote-catalog-project) for sharing values.
- **No remote watching.** `etymaRemoteContract` and `etymaRemoteValidation` each run once per
  dev-server start and once per build. No polling, webhooks, SSE or sync: a remote change is seen on the next start.
- **Source analysis is static.** `@etyma/tooling/source`, `/angular` and `/astro` find literal
  keys in recognised Etyma calls and follow only trivial project-local wrappers; they do not
  follow general dataflow or arbitrary module resolution, extract source messages or detect
  hardcoded copy. See [Conservative provenance limits](#conservative-provenance-limits). It reports
  `unreferenced` keys as candidates, not as safe to delete. The [`etyma analyze` CLI command](../cli#etyma-analyze)
  supplies local files and presents this result without changing the analyzer's semantics.
- **No full type-checking of `:function` options.** Variable function parity compares
  function _names_ directly annotating a shared variable; it does not compare option values
  (`style=long` vs. `style=short`), nor does it resolve a variable's type through an arbitrary
  chain of `.local` indirection — only the direct annotations `visit()` finds on that
  variable's own reference. When the message doesn't give the same variable one clear
  annotation everywhere it's directly used, the comparison is skipped rather than guessed at.
- **Duplicate locale, by exact JS object key,** cannot be represented — `catalogs` is a
  `Record<Locale, MessageSource>`, and objects cannot have two properties of the same name.
  `config.duplicate-locale` instead catches locale keys that are textually different but
  canonicalize to the same BCP 47 tag, which is the version of this mistake that is actually
  reachable through this API.

## Versioning

Unlike `@etyma/core`, `@etyma/angular` and `@etyma/analog` — which are released together as
one fixed version — `@etyma/tooling` versions independently, and so does
[`@etyma/cli`](../cli), now built on top of it. Both are development tooling that will keep
evolving at their own pace — an MCP server and CMS integrations may follow — and a runtime
consumer installing only `@etyma/core` should never see an unrelated release because a
catalog-validation check or the CLI changed. See [`RELEASING.md`](../../RELEASING.md).

## Licence

[MIT](./LICENSE).
