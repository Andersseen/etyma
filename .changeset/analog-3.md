---
'@etyma/analog': minor
---

Support AnalogJS 3. `withLocalizedRoutes()` needs no change in your application: it now reads
the pages from the router instead of importing the `routes` export that Analog 3 removed.
AnalogJS 2.6 and later keep working.

Routes added with `withExtraRoutes()` are now served under the locale prefixes as well, and a
catch-all page no longer hides them.
