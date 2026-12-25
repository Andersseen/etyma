# @etyma/angular

## 1.2.1

### Patch Changes

- Updated dependencies []:
  - @etyma/core@1.2.1

## 1.2.0

### Minor Changes

- [#235](https://github.com/Andersseen/etyma/pull/235) [`bf24934`](https://github.com/Andersseen/etyma/commit/bf249347282f12a505b0c222e364c284f58ac498) Thanks [@Andersseen](https://github.com/Andersseen)! - With `cache` on, `createHttpMessageLoader` keeps the remote's `ETag` and sends it back when it
  renews a catalog. A remote that answers 304 is not downloaded from again.

- [#231](https://github.com/Andersseen/etyma/pull/231) [`ce90bdd`](https://github.com/Andersseen/etyma/commit/ce90bddea1d1153d1ca0ebe7fd04b8b9f3d1fc0f) Thanks [@Andersseen](https://github.com/Andersseen)! - `createHttpMessageLoader` can now keep a server fast and available when the remote is not. Its
  new third argument takes `timeoutMs`, `cache` (serve the catalog at hand, renew it after the
  response, optionally sharing it through `cloudflareCatalogStore()`) and `fallback` (catalogs
  known since the build). All three are off by default, and existing loaders behave as before.
  
  Loaders receive an optional second argument with the platform's `waitUntil`. `@etyma/analog`
  provides it on Cloudflare; in plain Angular, provide `ETYMA_LOADER_CONTEXT`.

### Patch Changes

- Updated dependencies [[`bf24934`](https://github.com/Andersseen/etyma/commit/bf249347282f12a505b0c222e364c284f58ac498), [`ce90bdd`](https://github.com/Andersseen/etyma/commit/ce90bddea1d1153d1ca0ebe7fd04b8b9f3d1fc0f)]:
  - @etyma/core@1.2.0

## 1.1.0

### Minor Changes

- [#212](https://github.com/Andersseen/etyma/pull/212) [`af168ef`](https://github.com/Andersseen/etyma/commit/af168eff056e81a73aa6df570e6b4f2127838870) Thanks [@Andersseen](https://github.com/Andersseen)! - Typed locales, a clearer canonical origin and a dev-server fix for stale catalog types.
  
  - `I18nDefinition` and `EtymaI18n` take a third `TLocale` type parameter (defaulting to `string`, so existing code is unaffected). `i18n.locale()`, `i18n.locales` and `i18n.sourceLocale` are now the union given to `defineI18n({ locales: [...] })` when the service comes from `injectI18n(i18n)`.
  - `@etyma/analog`: the `origin` option is now documented as the way to point canonical and `hreflang` URLs at production, instead of at a preview deployment's own host. Behaviour is unchanged.
  - `@etyma/tooling`: new `etymaCatalogReload()` Vite plugin (`@etyma/tooling/vite`) that invalidates the modules depending on a catalog when it changes, so a running dev server no longer keeps the old typed keys.

### Patch Changes

- Updated dependencies [[`af168ef`](https://github.com/Andersseen/etyma/commit/af168eff056e81a73aa6df570e6b4f2127838870)]:
  - @etyma/core@1.1.0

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

## 0.6.0

### Patch Changes

- Updated dependencies [[`c45d5c5`](https://github.com/Andersseen/etyma/commit/c45d5c5877baf88f029387611b8b1e9a35602c50)]:
  - @etyma/core@0.6.0

## 0.5.0

### Patch Changes

- Updated dependencies [[`0071bfd`](https://github.com/Andersseen/etyma/commit/0071bfde05083af477deb71b59cdcfe8af4e99ab)]:
  - @etyma/core@0.5.0

## 0.4.0

### Patch Changes

- Updated dependencies [[`9983bb9`](https://github.com/Andersseen/etyma/commit/9983bb9e5f2eff785e7c6e6e4d2d5a2a0a0bacf5)]:
  - @etyma/core@0.4.0

## 0.3.0

### Minor Changes

- [#76](https://github.com/Andersseen/etyma/pull/76) [`1d8bf9e`](https://github.com/Andersseen/etyma/commit/1d8bf9e02d92ea25361ed44e76330d50b9a5c8df) Thanks [@Andersseen](https://github.com/Andersseen)! - `t()` now checks params for messages whose text TypeScript knows. For a source catalog
  written with `defineMessages()` - or as an object literal passed to `defineI18n` - each
  message's MessageFormat 2 variables are read from its literal type, and `t()` requires
  exactly those:
  
  ```ts
  const source = defineMessages({ welcome: 'Hello, {$name}!', nav: { docs: 'Docs' } });
  
  t('welcome', { name: 'Ada' }); // ok
  t('welcome'); // error: `name` is required
  t('welcome', { nmae: 'Ada' }); // error
  t('nav.docs'); // ok: no variables, params stay optional
  ```
  
  Placeholders, `.input` declarations and variable option values (`=$digits`) count; names
  bound by `.local` do not. Array elements are typed per index. A key typed as a union needs
  the params of every member. Param values keep the existing `MessageParamValue` type.
  
  Messages typed as plain `string` - every message in an imported `.json` file - keep optional,
  untyped params unless a generated `MessageContract` lists their variables: `defineRemoteI18n`
  and, optionally, `defineI18n` take one (see the contract changesets).
  
  - `@etyma/core`: new types `MessageVariables`, `MessageParamsOf`, `MessageArgs`,
    `MessageParamsMap` and `MessageParamValue`. `I18nDefinition`, `Translator` and
    `createTranslator` take a second, defaulted type parameter, `TParams`; `defineI18n`
    infers it from `source`. The type-level reading is checked against the `messageformat`
    parser in `@etyma/tooling`'s tests.
  - `@etyma/angular`: `EtymaI18n`, `TranslateFn`, `injectI18n` and `injectT` carry `TParams`,
    so strict templates check params too. New `PartsFn` type for `parts`.
  - `@etyma/astro`: `AstroI18n` and `createAstroI18n` carry `TParams`.
  
  This can surface new compile errors in code that calls `t()` on a `defineMessages()` message
  without the params it declares. That call already rendered a `{$name}` fallback at runtime,
  so the error points at an existing bug.

### Patch Changes

- Updated dependencies [[`f8edbfe`](https://github.com/Andersseen/etyma/commit/f8edbfe75fcbabaa339c941226475f2cd008e141), [`8d1a1a2`](https://github.com/Andersseen/etyma/commit/8d1a1a2751d21f8fa8343760f915ec57299dd473), [`0775ec1`](https://github.com/Andersseen/etyma/commit/0775ec1b70508c5067cc6cf91a16926e9c29d12f), [`1d8bf9e`](https://github.com/Andersseen/etyma/commit/1d8bf9e02d92ea25361ed44e76330d50b9a5c8df)]:
  - @etyma/core@0.3.0

## 0.2.0

### Minor Changes

- [#39](https://github.com/Andersseen/etyma/pull/39) [`bc323da`](https://github.com/Andersseen/etyma/commit/bc323da957475af6a22654715907f174a6a19ee6) Thanks [@Andersseen](https://github.com/Andersseen)! - Add a remote catalog mode: every locale, including the source locale, may now be loaded
  asynchronously — from a CDN, a headless CMS, or any HTTP endpoint — while `t()` keeps its
  precise, compile-time-checked keys.
  
  - `defineRemoteI18n(options)` — the remote counterpart to `defineI18n`. Every locale needs a
    loader, including the source locale (the inverse of `defineI18n`, where the source locale
    must not have one); the compile-time key contract comes from `contract` instead of a static
    `source` object.
  - `defineMessageContract(keys)` / `MessageContract<TKey>` — a message-key contract independent
    of any translation values, for a definition whose source catalog is not available
    statically. Typically generated by tooling from a remote catalog's shape, not written by
    hand.
  - `createHttpMessageLoader(url, init?)` — a small `fetch`-based `MessageLoader` for the common
    case of one JSON catalog per locale on a CDN or endpoint.
  - `I18nDefinition.sourceCatalog` is now `MessageCatalog | undefined`: present immediately in
    static mode, `undefined` until the source locale's own loader has run in remote mode.
    `defineI18n`'s own return type still narrows it back to non-optional, so existing static-mode
    code is unaffected.
  - `CatalogRegistry.load()` now guarantees the source locale is loaded before resolving a
    target locale's load, concurrently where both are remote — the fallback catalog a target
    locale relies on is never missing. In static mode, where the source is always already in
    memory, this is a no-op.
  - `CatalogRegistry.dehydrate()`/`hydrate()` now include and adopt the source locale exactly
    when it was itself loaded remotely, so a server-fetched remote source transfers to the
    browser instead of being fetched again on hydration. Static mode's source catalog is still
    left out of the transfer payload, since it ships in the bundle already.
  - `CatalogRegistryOptions.onContractDrift` — an optional, development-only callback reporting
    when a loaded remote source catalog's keys do not match its build-time contract.
  - `@etyma/angular`'s translator now reads its fallback catalog from the registry instead of
    from the frozen definition, and reports contract drift through `console.warn` in
    development. This is the only behavior-affecting change in this package — static-mode
    consumers see no change.
  
  Existing `defineI18n` consumers are unaffected: the static source catalog is still preloaded,
  still excluded from hydration, and target-locale loading is unchanged.

### Patch Changes

- Updated dependencies [[`bc323da`](https://github.com/Andersseen/etyma/commit/bc323da957475af6a22654715907f174a6a19ee6), [`219a7dd`](https://github.com/Andersseen/etyma/commit/219a7ddd08a724f998e9453659c66eda732f046e)]:
  - @etyma/core@0.2.0

## 0.1.1

### Patch Changes

- [#35](https://github.com/Andersseen/etyma/pull/35) [`196d41f`](https://github.com/Andersseen/etyma/commit/196d41ff0d184f4bca26234bb88ae755095fb0ab) Thanks [@Andersseen](https://github.com/Andersseen)! - Transfer the active SSR locale together with loaded catalogs so hydrated Angular and Analog apps start in the server-rendered locale without a source-locale flash or duplicate catalog import.
- Updated dependencies [[`196d41f`](https://github.com/Andersseen/etyma/commit/196d41ff0d184f4bca26234bb88ae755095fb0ab)]:
  - @etyma/core@0.1.1

## 0.1.0

### Minor Changes

- First release.

  Signal-native Angular bindings for Etyma: `provideEtyma`, `injectI18n`, `injectT`, a
  `locale` signal that `t()` reads, lazy catalog loading with request-scoped state, and
  server-to-browser catalog transfer. Zoneless-first; nothing requires Zone.js.
