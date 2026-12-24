import type { Locale } from './locale.js';
import type { MessageLoaderContext } from './loader.js';
import { flattenMessages, type MessageSource } from './messages.js';

/** A catalog and when the remote served it, in epoch milliseconds. Plain JSON. */
export interface StoredCatalog {
  readonly messages: MessageSource;
  readonly fetchedAt: number;
  /** The `ETag` it came with, sent back to ask whether it has changed. */
  readonly etag?: string | undefined;
}

/**
 * Somewhere to keep catalogs that outlives one server process, shared between several.
 *
 * Either method may fail or be slow: the cache then behaves as if the store were empty.
 */
export interface CatalogStore {
  get(url: string): Promise<StoredCatalog | undefined>;
  set(url: string, catalog: StoredCatalog): Promise<void>;
}

export interface CatalogCacheOptions {
  /** Age after which a catalog is renewed, behind the response. Five minutes by default. */
  readonly maxAgeMs?: number | undefined;
  /** A second level shared between server processes, such as {@link cloudflareCatalogStore}. */
  readonly store?: CatalogStore | undefined;
}

/** Catalogs known when the application was built. */
export interface CatalogFallback {
  /** When they were downloaded, in epoch milliseconds. */
  readonly fetchedAt: number;
  readonly catalogs: Readonly<Record<Locale, MessageSource>>;
}

const DEFAULT_MAX_AGE_MS = 5 * 60_000;

/** Pause between attempts, so an outage is not hammered by every visit. */
const RETRY_MS = 30_000;

/** The store is an optimisation; past this a render goes on without it. */
const STORE_TIMEOUT_MS = 100;

/** What the remote answered; the `known` catalog again when it says nothing has changed. */
export type RequestedCatalog = Pick<StoredCatalog, 'messages' | 'etag'>;

type RequestCatalog = (
  locale: Locale,
  url: string,
  known?: StoredCatalog,
) => Promise<RequestedCatalog>;

/**
 * Serves the best catalog already at hand and renews it behind the response.
 *
 * The one deliberate exception to "no state shared between requests". It is safe because of
 * what is shared: catalog contents, which are the same for every visitor, and never the
 * active locale. Only resolved values are kept - a Cloudflare Worker cannot await, in one
 * request, a network operation another request started - and never a failure.
 */
export function createCatalogCache(
  request: RequestCatalog,
  options: CatalogCacheOptions | undefined,
  fallback: CatalogFallback | undefined,
): (
  locale: Locale,
  url: string,
  context: MessageLoaderContext | undefined,
) => Promise<MessageSource> {
  const maxAgeMs = options?.maxAgeMs ?? DEFAULT_MAX_AGE_MS;
  const store = options?.store;
  const memory = new Map<string, StoredCatalog>();
  const nextAttempt = new Map<string, number>();

  const isFresh = (entry: StoredCatalog): boolean => Date.now() - entry.fetchedAt < maxAgeMs;

  const builtIn = (locale: Locale): StoredCatalog | undefined => {
    const messages =
      fallback && Object.hasOwn(fallback.catalogs, locale) ? fallback.catalogs[locale] : undefined;

    return fallback && messages ? { messages, fetchedAt: fallback.fetchedAt } : undefined;
  };

  /** Keeps the newer of the two: after a deployment the store can be older than the build. */
  const remember = (url: string, entry: StoredCatalog): StoredCatalog => {
    const current = memory.get(url);

    if (current !== undefined && current.fetchedAt > entry.fetchedAt) {
      return current;
    }

    memory.set(url, entry);

    return entry;
  };

  const readStore = async (url: string): Promise<StoredCatalog | undefined> => {
    try {
      const entry = await store?.get(url);

      return entry !== undefined && isCatalog(entry.messages) ? entry : undefined;
    } catch {
      return undefined;
    }
  };

  const fetchAndStore = async (
    locale: Locale,
    url: string,
    context: MessageLoaderContext | undefined,
  ): Promise<StoredCatalog> => {
    const { messages, etag } = await request(locale, url, memory.get(url));

    // Returned but not kept: the caller reports what is wrong with it, and the next request
    // asks again.
    if (!isCatalog(messages)) {
      return { messages, fetchedAt: 0 };
    }

    const entry = remember(url, {
      messages,
      fetchedAt: Date.now(),
      ...(etag !== undefined && { etag }),
    });

    if (store !== undefined) {
      inBackground(store.set(url, entry), context);
    }

    return entry;
  };

  const renew = async (
    locale: Locale,
    url: string,
    context: MessageLoaderContext | undefined,
  ): Promise<void> => {
    // Another process may have renewed it already.
    const shared = await readStore(url);

    if (shared !== undefined && isFresh(remember(url, shared))) {
      return;
    }

    try {
      const { fetchedAt } = await fetchAndStore(locale, url, context);

      if (fetchedAt === 0) {
        throw new Error('the response is not a message catalog.');
      }
    } catch (error) {
      warn(
        `[etyma] kept the cached "${locale}" catalog: ` +
          (error instanceof Error ? error.message : String(error)),
      );
    }
  };

  const renewLater = (
    locale: Locale,
    url: string,
    context: MessageLoaderContext | undefined,
  ): void => {
    if (Date.now() < (nextAttempt.get(url) ?? 0)) {
      return;
    }

    nextAttempt.set(url, Date.now() + RETRY_MS);
    inBackground(renew(locale, url, context), context);
  };

  return async (locale, url, context) => {
    const built = builtIn(locale);

    // No cache, only a safety net: ask every time, and use the build's copy if that fails.
    if (options === undefined) {
      try {
        const { messages } = await request(locale, url);

        return built !== undefined && !isCatalog(messages) ? built.messages : messages;
      } catch (error) {
        if (built === undefined) {
          throw error;
        }

        return built.messages;
      }
    }

    const known = memory.get(url);

    if (known !== undefined) {
      if (!isFresh(known)) {
        renewLater(locale, url, context);
      }

      return known.messages;
    }

    const shared = await within(STORE_TIMEOUT_MS, readStore(url));

    if (shared !== undefined) {
      remember(url, shared);
    }

    if (built !== undefined) {
      remember(url, built);
    }

    const best = memory.get(url);

    if (best === undefined) {
      return (await fetchAndStore(locale, url, context)).messages;
    }

    // A build's copy says nothing about edits made since, however recent it looks.
    if (best === built || !isFresh(best)) {
      renewLater(locale, url, context);
    }

    return best.messages;
  };
}

/** The part of Cloudflare's Cache API this uses. */
interface EdgeCache {
  match(key: string): Promise<{ json(): Promise<unknown> } | undefined>;
  put(key: string, response: unknown): Promise<void>;
}

/** How long a data center keeps a copy nobody renewed. */
const EDGE_MAX_AGE_S = 24 * 60 * 60;

/**
 * Shares catalogs between the Workers of one Cloudflare data center, through its Cache API.
 *
 * Without it, each new Worker starts from the catalogs of the build. Anywhere but Cloudflare
 * it does nothing, so the same configuration runs locally.
 */
export function cloudflareCatalogStore(): CatalogStore {
  const edge = (): EdgeCache | undefined =>
    (globalThis as { readonly caches?: { readonly default?: EdgeCache } }).caches?.default;

  // Not the catalog's own URL: `fetch` reads the same cache, and a renewal must not be
  // answered with the copy it is about to replace.
  const keyOf = (url: string): string =>
    `${url}${url.includes('?') ? '&' : '?'}etyma-catalog-store`;

  return {
    async get(url) {
      const response = await edge()?.match(keyOf(url));

      return (await response?.json()) as StoredCatalog | undefined;
    },

    async set(url, catalog) {
      const cache = edge();

      if (cache === undefined) {
        return;
      }

      const { Response } = globalThis as unknown as {
        readonly Response: new (body: string, init: unknown) => unknown;
      };

      await cache.put(
        keyOf(url),
        new Response(JSON.stringify(catalog), {
          headers: {
            'content-type': 'application/json',
            'cache-control': `public, max-age=${EDGE_MAX_AGE_S}`,
          },
        }),
      );
    },
  };
}

/** Whether `messages` is a usable catalog: an error page parsed as JSON must not be kept. */
function isCatalog(messages: unknown): messages is MessageSource {
  if (typeof messages !== 'object' || messages === null || Array.isArray(messages)) {
    return false;
  }

  try {
    return flattenMessages(messages as MessageSource).size > 0;
  } catch {
    return false;
  }
}

/** Runs `work` past the response. It is never awaited, so its failure must not go unhandled. */
function inBackground(work: Promise<unknown>, context: MessageLoaderContext | undefined): void {
  const settled = work.catch(() => undefined);

  context?.waitUntil?.(settled);
}

interface PlatformGlobals {
  setTimeout(callback: () => void, milliseconds: number): unknown;
  clearTimeout(timer: unknown): void;
  readonly console?: { warn(message: string): void };
}

function platform(): PlatformGlobals {
  const globals: unknown = globalThis;

  return globals as PlatformGlobals;
}

function warn(message: string): void {
  platform().console?.warn(message);
}

/** `work`, or `undefined` once `milliseconds` have passed. */
async function within<T>(
  milliseconds: number,
  work: Promise<T | undefined>,
): Promise<T | undefined> {
  let timer: unknown;
  const expired = new Promise<undefined>(resolve => {
    timer = platform().setTimeout(() => {
      resolve(undefined);
    }, milliseconds);
  });

  try {
    return await Promise.race([work, expired]);
  } finally {
    platform().clearTimeout(timer);
  }
}
