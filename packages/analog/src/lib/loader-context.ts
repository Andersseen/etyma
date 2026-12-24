import { inject } from '@angular/core';
import { REQUEST } from '@analogjs/router/tokens';
import type { MessageLoaderContext } from '@etyma/core';

type WaitUntil = NonNullable<MessageLoaderContext['waitUntil']>;

/**
 * The request's `waitUntil`, wherever the server under Analog puts it.
 *
 * Analog hands the renderer Node's request, whose type knows nothing about this. Nitro 2 -
 * under Analog 2 and 3 - keeps the platform context in `__unenv__`; the newer server runtimes
 * put `waitUntil` on the request itself. With neither, background work simply runs, which is
 * right for a Node server.
 */
export function createLoaderContext(): MessageLoaderContext {
  const request = inject(REQUEST, { optional: true }) as {
    readonly waitUntil?: WaitUntil;
    readonly __unenv__?: { readonly waitUntil?: WaitUntil };
  } | null;
  const owner = request?.waitUntil === undefined ? request?.__unenv__ : request;

  return owner?.waitUntil === undefined ? {} : { waitUntil: work => owner.waitUntil?.(work) };
}
