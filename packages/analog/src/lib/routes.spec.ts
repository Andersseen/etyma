import { provideFileRouter, withExtraRoutes } from '@analogjs/router';
import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import {
  ROUTES,
  Router,
  UrlSegment,
  type CanMatchFn,
  type Route,
  type Routes,
} from '@angular/router';
import { ETYMA_LOCALE_SWITCH, EtymaI18n, provideEtyma } from '@etyma/angular';
import { defineI18n, type MessageLoader } from '@etyma/core';
import { EMPTY } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ETYMA_LOCALE_PARAM, withLocalizedRoutes } from './routes.js';
import { provideEtymaAnalog } from './provide.js';

const definition = defineI18n({
  locales: ['en', 'es', 'uk'],
  sourceLocale: 'en',
  source: { nav: { docs: 'Docs' } },
  loaders: {
    es: () => ({ nav: { docs: 'Documentación' } }),
    uk: () => ({ nav: { docs: 'Документація' } }),
  },
});

function definitionWith(loaders: { es?: MessageLoader; uk?: MessageLoader }) {
  return defineI18n({
    locales: ['en', 'es', 'uk'],
    sourceLocale: 'en',
    source: { nav: { docs: 'Docs' } },
    loaders: {
      es: loaders.es ?? (() => ({ nav: { docs: 'Documentación' } })),
      uk: loaders.uk ?? (() => ({ nav: { docs: 'Документація' } })),
    },
  });
}

let routes: Routes;

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [provideEtyma(definition), provideFileRouter(withLocalizedRoutes())],
  });

  // `ROUTES` is a multi provider; Analog registers the localized branches ahead of the
  // file-based ones, which is what makes the prefixed branch win the match.
  routes = TestBed.inject(ROUTES).flat();
});

/** Runs a route's `canMatch` guard against a URL the way the router would. */
function canMatch(route: Route | undefined, path: string): boolean {
  const guard = route?.canMatch?.[0] as CanMatchFn | undefined;

  if (route === undefined || guard === undefined) {
    throw new Error('route has no canMatch guard');
  }

  const segments = path
    .split('/')
    .filter(Boolean)
    .map(part => new UrlSegment(part, {}));

  return TestBed.runInInjectionContext(() => guard(route, segments)) as boolean;
}

/** The pages a branch serves, resolved the way the router would on entering it. */
function pagesUnder(route: Route): Routes {
  return TestBed.runInInjectionContext(() => route.loadChildren?.()) as Routes;
}

describe('withLocalizedRoutes', () => {
  it('serves the page tree under a locale prefix and under the bare path', () => {
    expect(routes[0]?.path).toBe(`:${ETYMA_LOCALE_PARAM}`);
    expect(routes[1]?.path).toBe(`:${ETYMA_LOCALE_PARAM}`);
    expect(routes[2]?.path).toBe('');
  });

  it('matches a prefixed locale', () => {
    expect(canMatch(routes[1], '/es/docs')).toBe(true);
    expect(canMatch(routes[1], '/uk')).toBe(true);
  });

  it('does not mistake a page for a locale', () => {
    expect(canMatch(routes[1], '/docs')).toBe(false);
    expect(canMatch(routes[1], '/docs/button')).toBe(false);
    expect(canMatch(routes[1], '/')).toBe(false);
  });

  it('does not match an unconfigured locale', () => {
    expect(canMatch(routes[1], '/de/docs')).toBe(false);
  });

  it('does not match the source locale, which is served without a prefix', () => {
    expect(canMatch(routes[1], '/en/docs')).toBe(false);
  });

  it('matches the source locale on its redirect branch', () => {
    expect(canMatch(routes[0], '/en/docs')).toBe(true);
    expect(canMatch(routes[0], '/es/docs')).toBe(false);
  });

  it('leaves the unprefixed branch open to everything, so it can act as the fallback', () => {
    expect(routes[2]?.canMatch).toBeUndefined();
  });

  it('guards both branches, so the locale follows the URL in either direction', () => {
    expect(routes[0]?.canActivate).toHaveLength(1);
    expect(routes[1]?.canActivate).toHaveLength(1);
    expect(routes[2]?.canActivate).toHaveLength(1);
  });

  it('re-runs its guards on every navigation, not only on the first', () => {
    expect(routes[1]?.runGuardsAndResolvers).toBe('always');
    expect(routes[2]?.runGuardsAndResolvers).toBe('always');
  });
});

describe('the pages behind each branch', () => {
  const page = (path: string): Route => ({ path, children: [] });

  /** Registers `files` where Analog puts its file-based routes: after everything else. */
  function branches(files: Routes, extra: Routes): Routes {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideEtyma(definition),
        provideFileRouter(withLocalizedRoutes(), withExtraRoutes(extra)),
        { provide: ROUTES, multi: true, useFactory: () => files },
      ],
    });

    return TestBed.inject(ROUTES).flat().slice(0, 3);
  }

  it('are the routes the application registered, wherever Analog got them from', () => {
    const docs = page('docs');

    for (const branch of branches([docs], [])) {
      expect(pagesUnder(branch)).toContain(docs);
    }
  });

  it('include extra routes, so those are localized too', () => {
    const changelog = page('changelog');

    for (const branch of branches([page('docs')], [changelog])) {
      expect(pagesUnder(branch)).toContain(changelog);
    }
  });

  it('prefer a page file to an extra route with the same path', () => {
    const file = page('docs');
    const extra = page('docs');
    const [branch] = branches([file], [extra]);
    const pages = pagesUnder(branch!);

    expect(pages.indexOf(file)).toBeLessThan(pages.indexOf(extra));
  });

  it('try a catch-all page last, so it does not hide an extra route', () => {
    const notFound = page('**');
    const [branch] = branches([notFound, page('docs')], [page('changelog')]);

    expect(pagesUnder(branch!).at(-1)).toBe(notFound);
  });

  it('are one page tree shared between the branches, so a page chunk is fetched once', () => {
    const docs = page('docs');
    const trees = branches([docs], []).map(pagesUnder);

    expect(trees).toHaveLength(3);
    for (const tree of trees) {
      expect(tree.find(route => route.path === 'docs')).toBe(docs);
    }
  });

  it('never include the localized branches themselves', () => {
    for (const branch of branches([page('docs')], [])) {
      expect(pagesUnder(branch).some(route => route.path === `:${ETYMA_LOCALE_PARAM}`)).toBe(false);
    }
  });
});

describe('the prefixed locale guard', () => {
  it('loads and activates the locale the URL names before the page renders', async () => {
    const i18n = TestBed.inject(EtymaI18n);
    const guard = routes[1]?.canActivate?.[0] as
      ((route: { paramMap: { get(name: string): string | null } }) => Promise<boolean>) | undefined;

    const allowed = await TestBed.runInInjectionContext(() =>
      guard?.({ paramMap: { get: () => 'es' } }),
    );

    expect(allowed).toBe(true);
    expect(i18n.locale()).toBe('es');
    expect(i18n.t('nav.docs')).toBe('Documentación');
  });

  it('restores the source locale on the unprefixed branch', async () => {
    const i18n = TestBed.inject(EtymaI18n);
    await i18n.setLocale('uk');

    const guard = routes[2]?.canActivate?.[0] as
      ((_route: unknown, state: { url: string }) => Promise<boolean>) | undefined;
    await TestBed.runInInjectionContext(() => guard?.({}, { url: '/docs' }));

    expect(i18n.locale()).toBe('en');
    expect(i18n.t('nav.docs')).toBe('Docs');
  });

  it('follows the URL being navigated to, not the page being left', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideEtyma(definition),
        provideFileRouter(withLocalizedRoutes()),
        // What a browser reports while guards run: the address bar has not moved yet.
        { provide: Location, useValue: { path: () => '/es/docs' } },
      ],
    });

    const localRoutes = TestBed.inject(ROUTES).flat();
    const i18n = TestBed.inject(EtymaI18n);
    await i18n.activate('es');

    const guard = localRoutes[2]?.canActivate?.[0] as
      ((_route: unknown, state: { url: string }) => Promise<boolean>) | undefined;
    await TestBed.runInInjectionContext(() => guard?.({}, { url: '/docs' }));

    expect(i18n.locale()).toBe('en');
    expect(i18n.t('nav.docs')).toBe('Docs');
  });
});

describe('the Analog locale switch', () => {
  it('lets the most recent switch win when catalog loads finish out of order', async () => {
    let releaseSpanish!: (catalog: { nav: { docs: string } }) => void;
    let releaseUkrainian!: (catalog: { nav: { docs: string } }) => void;

    const es = new Promise<{ nav: { docs: string } }>(resolve => {
      releaseSpanish = resolve;
    });
    const uk = new Promise<{ nav: { docs: string } }>(resolve => {
      releaseUkrainian = resolve;
    });
    const navigateByUrl = vi.fn(() => Promise.resolve(true));

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideEtyma(definitionWith({ es: () => es, uk: () => uk })),
        provideEtymaAnalog({ seo: false }),
        { provide: Location, useValue: { path: () => '/docs?tab=api#usage' } },
        { provide: Router, useValue: { navigateByUrl, events: EMPTY } },
      ],
    });

    const switchLocale = TestBed.inject(ETYMA_LOCALE_SWITCH);
    const spanishSwitch = switchLocale('es');
    const ukrainianSwitch = switchLocale('uk');

    releaseUkrainian({ nav: { docs: 'Документація' } });
    await ukrainianSwitch;

    expect(navigateByUrl).toHaveBeenCalledOnce();
    expect(navigateByUrl).toHaveBeenCalledWith('/uk/docs?tab=api#usage');

    releaseSpanish({ nav: { docs: 'Documentación' } });
    await spanishSwitch;

    expect(navigateByUrl).toHaveBeenCalledOnce();
  });

  it('leaves the language alone when the navigation to the source locale is refused', async () => {
    const navigateByUrl = vi.fn(() => Promise.resolve(false));

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideEtyma(definition),
        provideEtymaAnalog({ seo: false }),
        { provide: Location, useValue: { path: () => '/es/docs' } },
        { provide: Router, useValue: { navigateByUrl, events: EMPTY } },
      ],
    });

    const i18n = TestBed.inject(EtymaI18n);
    await i18n.activate('es');
    await i18n.setLocale('en');

    expect(navigateByUrl).toHaveBeenCalledWith('/docs');
    expect(i18n.locale()).toBe('es');
  });
});
