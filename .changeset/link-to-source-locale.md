---
'@etyma/analog': patch
---

Fix links to the source locale. Following `<a [routerLink]="i18n.path('/docs', 'en')">` from
`/es/docs` moved the URL and `<html lang>` to English but left `i18n.locale()` and every
translated text in Spanish; browser back and forward could do the same. The language now
always follows the URL being navigated to.

`setLocale()` to the source locale no longer changes the language before the navigation: if a
guard refuses it, the page stays in the language of its URL.
