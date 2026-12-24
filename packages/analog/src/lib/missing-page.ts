import { DestroyRef, inject, InjectionToken, signal, type WritableSignal } from '@angular/core';
import { Location } from '@angular/common';
import { NavigationError, Router, type CanActivateFn } from '@angular/router';

import { injectPageResponse } from './response.js';

/** The last URL known to have no page, so the head never presents it as one. */
export const MISSING_URL = new InjectionToken<WritableSignal<string | undefined>>(
  'etyma.missing-url',
  { providedIn: 'root', factory: () => signal<string | undefined>(undefined) },
);

/** Angular's `RuntimeErrorCode.NO_MATCH`, which the router does not export. */
const NO_MATCH = 4002;

/**
 * Marks a page as the answer to URLs that do not exist.
 *
 * ```ts
 * // src/app/pages/[...not-found].page.ts
 * export const routeMeta: RouteMeta = { canActivate: [notFoundPage] };
 * ```
 *
 * The server then answers 404, and the head gets no canonical or `hreflang` links. Etyma
 * cannot tell on its own: a catch-all may just as well serve the real pages of a CMS.
 */
export const notFoundPage: CanActivateFn = (_route, state) => {
  injectMarkMissing()(state.url);

  return true;
};

/** Treats a URL no route matches, in an application without a catch-all, the same way. */
export function installMissingPageDetection(): void {
  const router = inject(Router);
  // Read now: the router puts the previous URL back before it reports the error.
  const requested = inject(Location).path(true);
  const markMissing = injectMarkMissing();

  const subscription = router.events.subscribe(event => {
    if (
      event instanceof NavigationError &&
      (event.error as { readonly code?: unknown } | null)?.code === NO_MATCH &&
      // A link that leads nowhere leaves the visitor on a page that does exist.
      !router.navigated &&
      event.url === router.serializeUrl(router.parseUrl(requested))
    ) {
      markMissing(event.url);
    }
  });

  inject(DestroyRef).onDestroy(() => {
    subscription.unsubscribe();
  });
}

function injectMarkMissing(): (url: string) => void {
  const missing = inject(MISSING_URL);
  const response = injectPageResponse();

  return url => {
    missing.set(url);

    // A redirect from a source-locale prefix stands: its target answers 404 itself.
    if (response !== null && response.statusCode < 300) {
      response.statusCode = 404;
    }
  };
}
