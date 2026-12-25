---
'@etyma/analog': patch
---

`@etyma/analog` warns when the server does not pass the request on. A `main.server.ts` that calls
`renderApplication()` without `provideServerContext()` used to lose the 404s, the 301s and, on
Cloudflare, the renewal of cached catalogs without a word.
