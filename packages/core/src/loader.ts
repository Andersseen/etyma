import {
  createCatalogCache,
  type CatalogCacheOptions,
  type CatalogFallback,
  type RequestedCatalog,
  type StoredCatalog,
} from './catalog-cache.js';
import { EtymaError } from './errors.js';
import type { Locale } from './locale.js';
import { flattenMessages, type MessageCatalog, type MessageSource } from './messages.js';

/** What `import('./es.json')` resolves to. */
export interface MessageModule {
  readonly default: MessageSource;
}

export type MessageLoaderResult = MessageSource | MessageModule;

/**
 * Produces the catalog for one locale, on demand.
 *
 * The only thing Etyma requires of a loader is that it eventually returns a
 * {@link MessageSource}. A dynamic `import()` of a JSON file is what an application starts
 * with; the same signature covers a `fetch` from a CDN or a CMS without the runtime
 * learning anything new about where messages come from.
 *
 * ```ts
 * const loaders = {
 *   es: () => import('./i18n/es.json'),
 *   uk: () => fetch('/i18n/uk.json').then(res => res.json()),
 * };
 * ```
 */
export type MessageLoader = (
  locale: Locale,
  context?: MessageLoaderContext,
) => MessageLoaderResult | Promise<MessageLoaderResult>;

/** What a framework integration can tell a loader about the request it is loading for. */
export interface MessageLoaderContext {
  /**
   * Keeps the server alive until `work` settles, after the response has been sent.
   *
   * Cloudflare Workers cancel whatever a request left unfinished, so a catalog renewed in the
   * background has to be registered here. Absent in a browser and on a long-lived server,
   * where nothing needs it.
   */
  readonly waitUntil?: (work: Promise<unknown>) => void;
}

/**
 * Unwraps a module namespace, and leaves a plain catalog alone.
 *
 * A catalog is allowed to have a top-level `default` key, so the check is for the module
 * markers a bundler actually sets rather than for the presence of the property.
 */
export function toMessageSource(result: unknown, locale: Locale): MessageSource {
  if (result === null || typeof result !== 'object') {
    throw new EtymaError(
      `Message loader for "${locale}" resolved to ${result === null ? 'null' : typeof result}; ` +
        'expected an object of messages.',
    );
  }

  const marked =
    (result as { [Symbol.toStringTag]?: unknown })[Symbol.toStringTag] === 'Module' ||
    (result as { __esModule?: unknown }).__esModule === true;

  if (!marked) {
    return result as MessageSource;
  }

  const inner: unknown = (result as { default?: unknown }).default;

  if (inner === null || typeof inner !== 'object') {
    throw new EtymaError(
      `Message loader for "${locale}" resolved to a module without a default export of messages.`,
    );
  }

  return inner as MessageSource;
}

/** Runs a loader and normalises whatever it returns into a flat catalog. */
export async function loadMessageCatalog(
  locale: Locale,
  loader: MessageLoader,
  context?: MessageLoaderContext,
): Promise<MessageCatalog> {
  return flattenMessages(toMessageSource(await loader(locale, context), locale));
}

/**
 * A minimal, structurally-typed subset of the Fetch API's request options.
 *
 * Deliberately not the ambient `RequestInit` DOM type: `@etyma/core` runs in browsers and in
 * edge runtimes such as Cloudflare Workers without depending on the DOM lib, so this names
 * only the shape {@link createHttpMessageLoader} forwards, not everything `fetch` accepts.
 */
export type HttpLoaderInit = Readonly<Record<string, unknown>>;

interface FetchResponse {
  readonly ok: boolean;
  readonly status: number;
  readonly statusText: string;
  readonly headers?: { get(name: string): string | null };
  json(): Promise<unknown>;
}

type FetchFunction = (input: string, init?: HttpLoaderInit) => Promise<FetchResponse>;

/**
 * The platform `fetch`, referenced structurally rather than through the ambient `fetch`
 * global - which does not exist in this package's own "ES2023, no DOM" type-checking
 * environment, even though every runtime that actually loads this code provides it.
 */
function platformFetch(): FetchFunction {
  return (globalThis as unknown as { readonly fetch: FetchFunction }).fetch;
}

/**
 * Loads a catalog over HTTP, from a CDN, a headless CMS, or any endpoint that returns a
 * {@link MessageSource} as JSON.
 *
 * Uses the platform `fetch`, nothing more: by default every call is a request, which on a
 * server means one per page render. `options` adds a time limit, a cache and a fallback; an
 * application that needs retries or auth writes its own {@link MessageLoader}. The result
 * still passes through {@link loadMessageCatalog}'s usual validation: a remote catalog gets
 * no less scrutiny than one bundled locally.
 *
 * ```ts
 * loaders: {
 *   en: createHttpMessageLoader('https://cdn.example.com/i18n/en.json'),
 *   es: createHttpMessageLoader(locale => `https://cdn.example.com/i18n/${locale}.json`),
 * }
 * ```
 */
export function createHttpMessageLoader(
  url: string | ((locale: Locale) => string),
  init?: HttpLoaderInit,
  options: HttpLoaderOptions = {},
): MessageLoader {
  const { cache, fallback } = options;
  const timeoutMs =
    options.timeoutMs ?? (cache || fallback ? DEFAULT_RENEWAL_TIMEOUT_MS : undefined);
  const request = (
    locale: Locale,
    target: string,
    known?: StoredCatalog,
  ): Promise<RequestedCatalog> => fetchCatalog(locale, target, withTimeout(init, timeoutMs), known);
  const cached = cache || fallback ? createCatalogCache(request, cache, fallback) : undefined;

  return (locale, context) => {
    const target = typeof url === 'function' ? url(locale) : url;

    return cached === undefined
      ? request(locale, target).then(({ messages }) => messages)
      : cached(locale, target, context);
  };
}

/** How {@link createHttpMessageLoader} behaves when the remote is slow, unchanged or down. */
export interface HttpLoaderOptions {
  /**
   * The longest a request may take, body included. Unlimited by default, and 3 seconds as
   * soon as `cache` or `fallback` is set.
   */
  readonly timeoutMs?: number | undefined;
  /** Keeps loaded catalogs in memory and renews them in the background. Off by default. */
  readonly cache?: CatalogCacheOptions | undefined;
  /**
   * Catalogs to serve when the remote does not answer, normally the ones downloaded during
   * the build by `etymaCatalogSnapshot` in `@etyma/tooling/vite`.
   *
   * With `cache`, they are also what the first render uses instead of waiting.
   */
  readonly fallback?: CatalogFallback | undefined;
}

const DEFAULT_RENEWAL_TIMEOUT_MS = 3_000;

interface AbortSignals {
  timeout(milliseconds: number): unknown;
  any(signals: readonly unknown[]): unknown;
}

/** Adds a time limit to `init`, next to a signal the application may already have set. */
function withTimeout(
  init: HttpLoaderInit | undefined,
  timeoutMs: number | undefined,
): HttpLoaderInit | undefined {
  if (timeoutMs === undefined) {
    return init;
  }

  const signals = (globalThis as unknown as { readonly AbortSignal: AbortSignals }).AbortSignal;
  const limit = signals.timeout(timeoutMs);
  const own = init?.['signal'];

  return { ...init, signal: own ? signals.any([own, limit]) : limit };
}

/**
 * Asks for the catalog only if it is no longer the one with this `ETag`.
 *
 * Not in a browser: its own HTTP cache already does this, and there the header would add a
 * CORS preflight that a public catalog endpoint need not answer.
 */
function ifChanged(init: HttpLoaderInit | undefined, etag: string): HttpLoaderInit | undefined {
  if ('document' in globalThis) {
    return init;
  }

  const { Headers } = globalThis as unknown as {
    readonly Headers: new (init: unknown) => { set(name: string, value: string): void };
  };
  const headers = new Headers(init?.['headers']);
  headers.set('if-none-match', etag);

  return { ...init, headers };
}

async function fetchCatalog(
  locale: Locale,
  url: string,
  init: HttpLoaderInit | undefined,
  known: StoredCatalog | undefined,
): Promise<RequestedCatalog> {
  const fetch = platformFetch();
  const failed = (cause: unknown): EtymaError =>
    new EtymaError(
      `Failed to fetch message catalog for "${locale}" from "${url}": ` +
        `${cause instanceof Error ? cause.message : String(cause)}.`,
    );

  let response: FetchResponse;

  try {
    response = await fetch(url, known?.etag === undefined ? init : ifChanged(init, known.etag));
  } catch (cause) {
    throw failed(cause);
  }

  if (response.status === 304 && known !== undefined) {
    return known;
  }

  if (!response.ok) {
    throw new EtymaError(
      `Failed to fetch message catalog for "${locale}" from "${url}": ` +
        `HTTP ${response.status} ${response.statusText}.`,
    );
  }

  try {
    const messages = (await response.json()) as MessageSource;

    return { messages, etag: response.headers?.get('etag') ?? undefined };
  } catch (cause) {
    // The time limit covers the body too, and running out of it is not a syntax error.
    if (cause instanceof Error && cause.name === 'TimeoutError') {
      throw failed(cause);
    }

    throw new EtymaError(`Message catalog for "${locale}" from "${url}" is not valid JSON.`);
  }
}
