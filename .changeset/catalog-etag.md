---
'@etyma/core': minor
'@etyma/angular': minor
'@etyma/analog': minor
---

With `cache` on, `createHttpMessageLoader` keeps the remote's `ETag` and sends it back when it
renews a catalog. A remote that answers 304 is not downloaded from again.
