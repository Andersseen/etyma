import { inject } from '@angular/core';
import {
  Router,
  ROUTES,
  type CanActivateFn,
  type CanMatchFn,
  type LoadChildrenCallback,
  type RouterFeatures,
  type Routes,
} from '@angular/router';
import { withExtraRoutes } from '@analogjs/router';
import { EtymaI18n, ETYMA_DEFINITION } from '@etyma/angular';
import { Location } from '@angular/common';

import { injectPageResponse } from './response.js';

/**
 * The route parameter the locale prefix is captured in.
 *
 * Prefixed rather than `locale` so it cannot collide with a parameter an application's own
 * page happens to use.
 */
export const ETYMA_LOCALE_PARAM = 'etymaLocale';

/**
 * Matches a URL whose first segment is a prefixed locale.
 *
 * Match-time rather than activate-time, so `/docs` - where `docs` is a page, not a language
 * - falls through to the unprefixed branch instead of 404ing inside this one.
 */
const isLocalePrefix: CanMatchFn = (_route, segments) => {
  const definition = inject(ETYMA_DEFINITION);
  const first = segments[0]?.path;

  return (
    first !== undefined && definition.router.isLocale(first) && first !== definition.sourceLocale
  );
};

/** Matches a source-locale prefix such as `/en/docs`, which redirects to `/docs`. */
const isSourceLocalePrefix: CanMatchFn = (_route, segments) => {
  const definition = inject(ETYMA_DEFINITION);

  return segments[0]?.path === definition.sourceLocale;
};

/**
 * Removes a duplicate source-locale prefix while preserving the current query and hash.
 *
 * On the server the response is a real redirect too, so a crawler never sees the page under
 * two URLs. The hash is not sent to a server; the browser carries it over.
 */
const redirectSourceLocalePrefix: CanActivateFn = () => {
  const definition = inject(ETYMA_DEFINITION);
  const location = inject(Location);
  const router = inject(Router);

  const response = injectPageResponse();
  // One leading slash: `/en//other.example` must not become a redirect to another site.
  const target = router.parseUrl(
    `/${definition.router.strip(location.path(true)).replace(/^\/+/, '')}`,
  );

  if (response !== null) {
    response.statusCode = 301;
    response.setHeader('location', location.prepareExternalUrl(router.serializeUrl(target)));
  }

  return target;
};

/**
 * Loads and activates the locale a prefixed URL names, before the page renders.
 *
 * Being a guard is the whole point: it runs as part of navigation, so the catalog is in
 * memory before the first component of `/es/docs` is created. On the server that means the
 * HTML in the response is already Spanish; in the browser it means clicking a link to
 * another language never renders a frame of the old one.
 */
const activatePrefixedLocale: CanActivateFn = route => {
  const i18n = inject(EtymaI18n);
  const locale = route.paramMap.get(ETYMA_LOCALE_PARAM);

  if (locale === null) {
    return false;
  }

  return i18n.activate(locale).then(() => true);
};

/**
 * Activates the locale of an unprefixed URL, which is always the source locale.
 *
 * Decided from the URL being navigated *to*. `Location` still reports the page being left
 * while guards run, so consulting it here keeps the old language on the new URL.
 */
const activateSourceLocale: CanActivateFn = (_route, state) => {
  const i18n = inject(EtymaI18n);
  const definition = inject(ETYMA_DEFINITION);

  return i18n.activate(definition.router.localeOf(state.url)).then(() => true);
};

/**
 * Serves every file-based page under both `/` and `/<locale>/`.
 *
 * ```ts
 * provideFileRouter(withLocalizedRoutes())
 * ```
 *
 * One set of page files, two URL shapes: the source locale keeps the URLs the site already
 * has, and every other locale gets a prefixed copy of the same tree. `withExtraRoutes`
 * inserts these ahead of the file-based routes, so the prefixed branch is tried first and
 * `/es/docs` cannot be mistaken for a page called `es`.
 *
 * The page tree - Markdown pages and `withExtraRoutes()` included - is whatever the
 * application registered with the router, read when a branch is first entered. Analog 2
 * exports its file-based routes and Analog 3 does not, but both register them in `ROUTES`.
 */
export function withLocalizedRoutes(): RouterFeatures {
  const loadPages: LoadChildrenCallback = () => pagesOf(inject(ROUTES), localized);

  const localized: Routes = [
    {
      path: `:${ETYMA_LOCALE_PARAM}`,
      canMatch: [isSourceLocalePrefix],
      canActivate: [redirectSourceLocalePrefix],
      loadChildren: loadPages,
    },
    {
      path: `:${ETYMA_LOCALE_PARAM}`,
      canMatch: [isLocalePrefix],
      canActivate: [activatePrefixedLocale],
      // The prefix changes without the branch being rebuilt when switching between two
      // prefixed locales, so the guard has to run on every navigation, not only the first.
      runGuardsAndResolvers: 'always',
      loadChildren: loadPages,
    },
    {
      path: '',
      canActivate: [activateSourceLocale],
      runGuardsAndResolvers: 'always',
      loadChildren: loadPages,
    },
  ];

  return withExtraRoutes(localized);
}

/**
 * Every route registered with the router except Etyma's own branches.
 *
 * Analog registers its file-based routes after any extra ones, so the groups are read last
 * to first: a page file wins over an extra route with the same path. A catch-all goes to the
 * very end, or a not-found page would hide every route registered after it.
 */
function pagesOf(registered: readonly Routes[], localized: Routes): Routes {
  const pages = registered
    .filter(group => group !== localized)
    .reverse()
    .flat();

  return [
    ...pages.filter(route => route.path !== '**'),
    ...pages.filter(route => route.path === '**'),
  ];
}
