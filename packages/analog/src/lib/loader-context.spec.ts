import { REQUEST } from '@analogjs/router/tokens';
import { TestBed } from '@angular/core/testing';
import { ETYMA_LOADER_CONTEXT, EtymaI18n, provideEtyma } from '@etyma/angular';
import { defineI18n, type MessageLoader } from '@etyma/core';
import { describe, expect, it, vi } from 'vitest';

import { createLoaderContext } from './loader-context.js';

/** Loads Spanish while rendering `request`, with a loader that leaves work behind. */
async function renderWith(request: unknown): Promise<Promise<unknown>> {
  const work = Promise.resolve();
  const es: MessageLoader = (_locale, context) => {
    context?.waitUntil?.(work);

    return { title: 'Hola' };
  };

  TestBed.configureTestingModule({
    providers: [
      provideEtyma(
        defineI18n({
          locales: ['en', 'es'],
          sourceLocale: 'en',
          source: { title: 'Hello' },
          loaders: { es },
        }),
      ),
      { provide: ETYMA_LOADER_CONTEXT, useFactory: createLoaderContext },
      { provide: REQUEST, useValue: request },
    ],
  });
  await TestBed.inject(EtymaI18n).load('es');

  return work;
}

describe('the loader context', () => {
  it('hands background work to the platform Nitro is running on', async () => {
    const waitUntil = vi.fn();

    const work = renderWith({ url: '/es', __unenv__: { waitUntil } });
    await work;

    expect(waitUntil).toHaveBeenCalledOnce();
  });

  it('prefers waitUntil on the request itself, where newer servers put it', async () => {
    const waitUntil = vi.fn();
    const legacy = vi.fn();

    await renderWith({ url: '/es', waitUntil, __unenv__: { waitUntil: legacy } });

    expect(waitUntil).toHaveBeenCalledOnce();
    expect(legacy).not.toHaveBeenCalled();
  });

  it('is empty on a plain Node server and in a browser', async () => {
    await expect(renderWith({ url: '/es' })).resolves.toBeUndefined();
    TestBed.resetTestingModule();
    await expect(renderWith(null)).resolves.toBeUndefined();
  });
});
