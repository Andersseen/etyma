# @etyma/analog

## 1.2.1

### Patch Changes

- [#238](https://github.com/Andersseen/etyma/pull/238) [`954afe2`](https://github.com/Andersseen/etyma/commit/954afe28cd00c55c17d4ee6fdbaa9bae0f87353e) Thanks [@Andersseen](https://github.com/Andersseen)! - `@etyma/analog` warns when the server does not pass the request on. A `main.server.ts` that calls
  `renderApplication()` without `provideServerContext()` used to lose the 404s, the 301s and, on
  Cloudflare, the renewal of cached catalogs without a word.
- Updated dependencies []:
  - @etyma/angular@1.2.1
  - @etyma/core@1.2.1

## 1.2.0

### Minor Changes

- [#229](https://github.com/Andersseen/etyma/pull/229) [`3ab8f59`](https://github.com/Andersseen/etyma/commit/3ab8f59350336eacf98f296f14f57fb5be2e04d6) Thanks [@Andersseen](https://github.com/Andersseen)! - Support AnalogJS 3. `withLocalizedRoutes()` needs no change in your application: it now reads
  the pages from the router instead of importing the `routes` export that Analog 3 removed.
  AnalogJS 2.6 and later keep working.
  
  Routes added with `withExtraRoutes()` are now served under the locale prefixes as well, and a
  catch-all page no longer hides them.

- [#235](https://github.com/Andersseen/etyma/pull/235) [`bf24934`](https://github.com/Andersseen/etyma/commit/bf249347282f12a505b0c222e364c284f58ac498) Thanks [@Andersseen](https://github.com/Andersseen)! - With `cache` on, `createHttpMessageLoader` keeps the remote's `ETag` and sends it back when it
  renews a catalog. A remote that answers 304 is not downloaded from again.

- [#233](https://github.com/Andersseen/etyma/pull/233) [`5252225`](https://github.com/Andersseen/etyma/commit/5252225e4f7993258f06400712e6d079b5be6edb) Thanks [@Andersseen](https://github.com/Andersseen)! - Search engines get the truth about URLs that are not pages:
  
  - A URL no route matches now answers 404 on the server, without canonical or `hreflang` links.
    Add the new `notFoundPage` guard to a `[...not-found].page.ts` for the same behaviour.
  - `/en/docs`, with `en` as the source locale, is an HTTP 301 to `/docs` on the server. It used
    to answer 200 with the page.
  - Prerendering without `origin` prints a warning, because those pages name `http://localhost`
    as their canonical URL.

- [#231](https://github.com/Andersseen/etyma/pull/231) [`ce90bdd`](https://github.com/Andersseen/etyma/commit/ce90bddea1d1153d1ca0ebe7fd04b8b9f3d1fc0f) Thanks [@Andersseen](https://github.com/Andersseen)! - `createHttpMessageLoader` can now keep a server fast and available when the remote is not. Its
  new third argument takes `timeoutMs`, `cache` (serve the catalog at hand, renew it after the
  response, optionally sharing it through `cloudflareCatalogStore()`) and `fallback` (catalogs
  known since the build). All three are off by default, and existing loaders behave as before.
  
  Loaders receive an optional second argument with the platform's `waitUntil`. `@etyma/analog`
  provides it on Cloudflare; in plain Angular, provide `ETYMA_LOADER_CONTEXT`.

### Patch Changes

- [#228](https://github.com/Andersseen/etyma/pull/228) [`136b4be`](https://github.com/Andersseen/etyma/commit/136b4be32878de4cff22b859d65659f486dd3202) Thanks [@Andersseen](https://github.com/Andersseen)! - Fix links to the source locale. Following `<a [routerLink]="i18n.path('/docs', 'en')">` from
  `/es/docs` moved the URL and `<html lang>` to English but left `i18n.locale()` and every
  translated text in Spanish; browser back and forward could do the same. The language now
  always follows the URL being navigated to.
  
  `setLocale()` to the source locale no longer changes the language before the navigation: if a
  guard refuses it, the page stays in the language of its URL.
- Updated dependencies [[`bf24934`](https://github.com/Andersseen/etyma/commit/bf249347282f12a505b0c222e364c284f58ac498), [`ce90bdd`](https://github.com/Andersseen/etyma/commit/ce90bddea1d1153d1ca0ebe7fd04b8b9f3d1fc0f)]:
  - @etyma/core@1.2.0
  - @etyma/angular@1.2.0

## 1.1.0

### Minor Changes

- [#212](https://github.com/Andersseen/etyma/pull/212) [`af168ef`](https://github.com/Andersseen/etyma/commit/af168eff056e81a73aa6df570e6b4f2127838870) Thanks [@Andersseen](https://github.com/Andersseen)! - Typed locales, a clearer canonical origin and a dev-server fix for stale catalog types.
  
  - `I18nDefinition` and `EtymaI18n` take a third `TLocale` type parameter (defaulting to `string`, so existing code is unaffected). `i18n.locale()`, `i18n.locales` and `i18n.sourceLocale` are now the union given to `defineI18n({ locales: [...] })` when the service comes from `injectI18n(i18n)`.
  - `@etyma/analog`: the `origin` option is now documented as the way to point canonical and `hreflang` URLs at production, instead of at a preview deployment's own host. Behaviour is unchanged.
  - `@etyma/tooling`: new `etymaCatalogReload()` Vite plugin (`@etyma/tooling/vite`) that invalidates the modules depending on a catalog when it changes, so a running dev server no longer keeps the old typed keys.

### Patch Changes

- Updated dependencies [[`af168ef`](https://github.com/Andersseen/etyma/commit/af168eff056e81a73aa6df570e6b4f2127838870)]:
  - @etyma/core@1.1.0
  - @etyma/angular@1.1.0

## 1.0.0

### Major Changes

- [#144](https://github.com/Andersseen/etyma/pull/144) [`e553130`](https://github.com/Andersseen/etyma/commit/e55313075d916409269296b11c93f819a18d743e) Thanks [@Andersseen](https://github.com/Andersseen)! - First stable release. The documented public API of every package is now covered by semantic
  versioning: no breaking change before 2.0. There are no API changes in this release - 1.0 is a
  stability promise, not a feature milestone.
  
  What is stable:
  
  - **Runtime** (`@etyma/core`): the typed MessageFormat 2 runtime - `defineI18n`,
    `defineRemoteI18n`, `defineMessages`, translators, loaders and the definition-first key utilities.
  - **Adapters** (`@etyma/angular`, `@etyma/analog`, `@etyma/astro`): Angular 21/22, Analog 2.6/2.7
    and Astro 6/7, with SSR request isolation and hydration without a locale refetch.
  - **Contracts**: `defineMessageContract({ keys, variables?, functions? })` and the generated
    contract format. New metadata arrives as new optional fields.
  - **Tooling and CLI** (`@etyma/tooling`, `@etyma/cli`): catalog validation, remote catalogs,
    contract generation and `--check`, and static source analysis for JS/TS, Angular templates and
    Astro files. Diagnostic codes and severities are never renamed or re-graded within a major;
    minors may add codes. CLI exit codes: `0` success, `1` validation or staleness failure, `2` usage,
    configuration, I/O, network or generation failure.
  
  Private files, internal representations and algorithms are not part of the promise. See
  [V1.md](https://github.com/Andersseen/etyma/blob/main/V1.md) for the full list.

### Patch Changes

- Updated dependencies [[`e553130`](https://github.com/Andersseen/etyma/commit/e55313075d916409269296b11c93f819a18d743e)]:
  - @etyma/core@1.0.0
  - @etyma/angular@1.0.0

## 0.6.0

### Patch Changes

- Updated dependencies [[`c45d5c5`](https://github.com/Andersseen/etyma/commit/c45d5c5877baf88f029387611b8b1e9a35602c50)]:
  - @etyma/core@0.6.0
  - @etyma/angular@0.6.0

## 0.5.0

### Patch Changes

- Updated dependencies [[`0071bfd`](https://github.com/Andersseen/etyma/commit/0071bfde05083af477deb71b59cdcfe8af4e99ab)]:
  - @etyma/core@0.5.0
  - @etyma/angular@0.5.0

## 0.4.0

### Patch Changes

- Updated dependencies [[`9983bb9`](https://github.com/Andersseen/etyma/commit/9983bb9e5f2eff785e7c6e6e4d2d5a2a0a0bacf5)]:
  - @etyma/core@0.4.0
  - @etyma/angular@0.4.0

## 0.3.0

### Patch Changes

- Updated dependencies [[`f8edbfe`](https://github.com/Andersseen/etyma/commit/f8edbfe75fcbabaa339c941226475f2cd008e141), [`8d1a1a2`](https://github.com/Andersseen/etyma/commit/8d1a1a2751d21f8fa8343760f915ec57299dd473), [`0775ec1`](https://github.com/Andersseen/etyma/commit/0775ec1b70508c5067cc6cf91a16926e9c29d12f), [`1d8bf9e`](https://github.com/Andersseen/etyma/commit/1d8bf9e02d92ea25361ed44e76330d50b9a5c8df)]:
  - @etyma/core@0.3.0
  - @etyma/angular@0.3.0

## 0.2.0

### Patch Changes

- Updated dependencies [[`bc323da`](https://github.com/Andersseen/etyma/commit/bc323da957475af6a22654715907f174a6a19ee6), [`219a7dd`](https://github.com/Andersseen/etyma/commit/219a7ddd08a724f998e9453659c66eda732f046e)]:
  - @etyma/core@0.2.0
  - @etyma/angular@0.2.0

## 0.1.1

### Patch Changes

- [#35](https://github.com/Andersseen/etyma/pull/35) [`196d41f`](https://github.com/Andersseen/etyma/commit/196d41ff0d184f4bca26234bb88ae755095fb0ab) Thanks [@Andersseen](https://github.com/Andersseen)! - Transfer the active SSR locale together with loaded catalogs so hydrated Angular and Analog apps start in the server-rendered locale without a source-locale flash or duplicate catalog import.
- Updated dependencies [[`196d41f`](https://github.com/Andersseen/etyma/commit/196d41ff0d184f4bca26234bb88ae755095fb0ab)]:
  - @etyma/angular@0.1.1
  - @etyma/core@0.1.1

## 0.1.0

### Minor Changes

- First release.

  AnalogJS integration for Etyma: one page tree served under `/` and `/<locale>/`, URL
  locale activation before render so server output is already translated, hydration with no
  second catalog fetch and no flash of the source language, and localized `<head>` metadata
  for `lang`, `dir`, canonical, absolute `hreflang` and `x-default`.
