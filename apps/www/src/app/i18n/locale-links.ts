import { Location } from '@angular/common';
import { computed, inject, signal, type Signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, type UrlTree } from '@angular/router';
import type { Locale } from '@etyma/core';

import { injectAppI18n } from './inject';

export interface LocaleLink {
  readonly locale: Locale;
  /** Written in the language it names, which is what a reader looks for. */
  readonly name: string;
  /** The page on screen in this language, with its query and fragment. */
  readonly url: UrlTree;
  readonly current: boolean;
}

const LOCALE_NAMES: Readonly<Record<string, string>> = {
  en: 'English',
  es: 'Español',
  uk: 'Українська',
};

/**
 * A link to the page on screen in every language.
 *
 * Links, not buttons that call `setLocale()`: they open in a new tab, they can be copied, and
 * they work before the scripts arrive. Etyma loads the catalog when the router follows one.
 */
export function injectLocaleLinks(): Signal<readonly LocaleLink[]> {
  const router = inject(Router);
  const i18n = injectAppI18n();
  // `Router.url` is `/` until the first navigation ends; `Location` already has the page's.
  const here = signal(inject(Location).path(true));

  router.events.pipe(takeUntilDestroyed()).subscribe(event => {
    if (event instanceof NavigationEnd) {
      here.set(event.urlAfterRedirects);
    }
  });

  return computed(() =>
    i18n.locales.map(locale => ({
      locale,
      name: LOCALE_NAMES[locale] ?? locale,
      url: router.parseUrl(i18n.path(here(), locale)),
      current: locale === i18n.locale(),
    })),
  );
}
