---
'@etyma/core': minor
'@etyma/angular': minor
'@etyma/analog': minor
---

`createHttpMessageLoader` can now keep a server fast and available when the remote is not. Its
new third argument takes `timeoutMs`, `cache` (serve the catalog at hand, renew it after the
response, optionally sharing it through `cloudflareCatalogStore()`) and `fallback` (catalogs
known since the build). All three are off by default, and existing loaders behave as before.

Loaders receive an optional second argument with the platform's `waitUntil`. `@etyma/analog`
provides it on Cloudflare; in plain Angular, provide `ETYMA_LOADER_CONTEXT`.
