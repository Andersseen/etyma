---
'@etyma/analog': minor
---

Search engines get the truth about URLs that are not pages:

- A URL no route matches now answers 404 on the server, without canonical or `hreflang` links.
  Add the new `notFoundPage` guard to a `[...not-found].page.ts` for the same behaviour.
- `/en/docs`, with `en` as the source locale, is an HTTP 301 to `/docs` on the server. It used
  to answer 200 with the page.
- Prerendering without `origin` prints a warning, because those pages name `http://localhost`
  as their canonical URL.
