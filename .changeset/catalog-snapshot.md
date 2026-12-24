---
'@etyma/tooling': minor
---

Add the `etymaCatalogSnapshot` Vite plugin and the `@etyma/tooling/catalogs` module: every
remote catalog, downloaded during `vite build` into the server bundle and never into the
browser's, for `createHttpMessageLoader`'s `fallback`.
