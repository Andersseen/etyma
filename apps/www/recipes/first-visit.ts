// src/server/middleware/first-visit.ts
import { defineEventHandler, getCookie, getHeader, sendRedirect, setCookie, setHeader } from 'h3';

import { preferredLocale } from './preferred-locale';

const LOCALES = ['en', 'es', 'uk'];
const SOURCE_LOCALE = 'en';

export default defineEventHandler(event => {
  if (event.method !== 'GET' || event.path.split('?')[0] !== '/') {
    return undefined;
  }

  // The home page now depends on the visitor, so no shared cache may keep it.
  setHeader(event, 'cache-control', 'private, no-store');

  if (getCookie(event, 'visited') !== undefined) {
    return undefined;
  }

  setCookie(event, 'visited', '1', { path: '/', maxAge: 31_536_000, sameSite: 'lax' });

  const locale = preferredLocale(getHeader(event, 'accept-language'), LOCALES);

  return locale === undefined || locale === SOURCE_LOCALE
    ? undefined
    : sendRedirect(event, `/${locale}`, 302);
});
