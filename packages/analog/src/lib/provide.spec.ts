import { REQUEST } from '@analogjs/router/tokens';
import { PLATFORM_ID, type EnvironmentProviders } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideEtyma } from '@etyma/angular';
import { defineI18n } from '@etyma/core';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';

import { provideEtymaAnalog } from './provide.js';

const definition = defineI18n({ locales: ['en'], sourceLocale: 'en', source: { title: 'Hello' } });
const ORIGIN = 'https://etyma.example';

let warn: MockInstance<typeof console.warn>;

beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** Starts the application on `platform`, with the request its renderer passed on, if any. */
function start(
  platform: 'server' | 'browser',
  request?: unknown,
  etymaAnalog: EnvironmentProviders = provideEtymaAnalog({ origin: ORIGIN }),
): void {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideEtyma(definition),
      etymaAnalog,
      { provide: PLATFORM_ID, useValue: platform },
      ...(request === undefined ? [] : [{ provide: REQUEST, useValue: request }]),
    ],
  });
  TestBed.inject(PLATFORM_ID);
}

describe('a server that does not pass the request on', () => {
  it('is reported, with what stops working and how to fix it', () => {
    start('server');

    expect(warn).toHaveBeenCalledOnce();
    const message = String(warn.mock.calls[0]?.[0]);
    expect(message).toContain('main.server.ts');
    expect(message).toContain('provideServerContext');
    expect(message).toContain('404');
  });

  it('is reported once, not on every page', () => {
    const etymaAnalog = provideEtymaAnalog({ origin: ORIGIN });

    start('server', undefined, etymaAnalog);
    start('server', undefined, etymaAnalog);

    expect(warn).toHaveBeenCalledOnce();
  });

  it('is reported without the localized head too', () => {
    start('server', undefined, provideEtymaAnalog({ seo: false }));

    expect(warn).toHaveBeenCalledOnce();
  });
});

describe('nothing is reported', () => {
  it('when the server passes the request on', () => {
    start('server', { url: '/', headers: {} });

    expect(warn).not.toHaveBeenCalled();
  });

  it('in a browser, where there is none', () => {
    start('browser');

    expect(warn).not.toHaveBeenCalled();
  });
});
