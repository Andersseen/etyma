import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  cloudflareCatalogStore,
  type CatalogFallback,
  type CatalogStore,
  type StoredCatalog,
} from './catalog-cache.js';
import { createHttpMessageLoader, type HttpLoaderOptions } from './loader.js';

const URL_EN = 'https://cdn.example.com/en.json';
const MINUTE = 60_000;

type Reply = () => Promise<unknown>;

let reply: Reply;
let requests: number;
let background: Promise<unknown>[];

const serves =
  (title: string): Reply =>
  () =>
    Promise.resolve({ ok: true, json: () => Promise.resolve({ title }) });
const isDown: Reply = () => Promise.reject(new Error('network down'));

beforeEach(() => {
  vi.useFakeTimers({ now: 1_000 * MINUTE });
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  requests = 0;
  background = [];
  vi.stubGlobal('fetch', () => {
    requests += 1;

    return reply();
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function loader(options: HttpLoaderOptions) {
  const load = createHttpMessageLoader('https://cdn.example.com/en.json', undefined, options);

  return () =>
    load('en', {
      waitUntil: work => {
        background.push(work);
      },
    });
}

/** Lets everything handed to `waitUntil` finish, as a server does after responding. */
async function afterResponse(): Promise<void> {
  while (background.length > 0) {
    await background.shift();
  }
}

function memoryStore(initial?: StoredCatalog) {
  const entries = new Map<string, StoredCatalog>(initial ? [[URL_EN, initial]] : []);
  const store: CatalogStore = {
    get: url => Promise.resolve(entries.get(url)),
    set: (url, entry) => {
      entries.set(url, entry);

      return Promise.resolve();
    },
  };

  return { store, entries };
}

const built = (title: string, ageMs = 0): CatalogFallback => ({
  fetchedAt: Date.now() - ageMs,
  catalogs: { en: { title } },
});

describe('without options', () => {
  it('asks the remote on every load, as it always has', async () => {
    reply = serves('Remote');
    const load = loader({});

    await load();
    await load();

    expect(requests).toBe(2);
  });
});

describe('a time limit', () => {
  it('is passed to fetch next to the signal the application set', async () => {
    const own = new AbortController();
    const fetch = vi.fn((_url: string, _init: RequestInit) => serves('Remote')());
    vi.stubGlobal('fetch', fetch);

    await createHttpMessageLoader(URL_EN, { signal: own.signal }, { timeoutMs: 50 })('en');

    const signal = fetch.mock.calls[0]?.[1].signal;
    expect(signal?.aborted).toBe(false);
    own.abort();
    expect(signal?.aborted).toBe(true);
  });

  it('gives up on a remote that never answers', async () => {
    vi.useRealTimers();
    vi.stubGlobal(
      'fetch',
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => {
            reject(init.signal?.reason as Error);
          });
        }),
    );

    await expect(
      createHttpMessageLoader(URL_EN, undefined, { timeoutMs: 10 })('en'),
    ).rejects.toThrow(/Failed to fetch message catalog for "en"/);
  });
});

describe('a cache', () => {
  it('serves a loaded catalog again without asking the remote', async () => {
    reply = serves('Remote');
    const load = loader({ cache: {} });

    await load();
    vi.advanceTimersByTime(4 * MINUTE);

    expect(await load()).toEqual({ title: 'Remote' });
    expect(requests).toBe(1);
  });

  it('serves an old catalog at once and renews it for the next request', async () => {
    reply = serves('Old');
    const load = loader({ cache: { maxAgeMs: MINUTE } });
    await load();

    vi.advanceTimersByTime(2 * MINUTE);
    reply = serves('New');

    expect(await load()).toEqual({ title: 'Old' });
    await afterResponse();
    expect(await load()).toEqual({ title: 'New' });
    expect(requests).toBe(2);
  });

  it('never makes a request wait for a renewal another one started', async () => {
    reply = serves('Old');
    const load = loader({ cache: { maxAgeMs: MINUTE } });
    await load();
    vi.advanceTimersByTime(2 * MINUTE);
    reply = () => new Promise(() => undefined);

    await load();

    expect(await load()).toEqual({ title: 'Old' });
    expect(requests).toBe(2);
  });

  it('keeps the catalog it has when a renewal fails, and pauses before trying again', async () => {
    reply = serves('Old');
    const load = loader({ cache: { maxAgeMs: MINUTE } });
    await load();
    vi.advanceTimersByTime(2 * MINUTE);
    reply = isDown;

    await load();
    await afterResponse();
    expect(await load()).toEqual({ title: 'Old' });
    expect(requests).toBe(2);

    vi.advanceTimersByTime(MINUTE);
    reply = serves('New');
    await load();
    await afterResponse();
    expect(await load()).toEqual({ title: 'New' });
  });

  it.each([
    ['an HTTP error', () => Promise.resolve({ ok: false, status: 500, statusText: 'Oops' })],
    [
      'a body that is not a catalog',
      () => Promise.resolve({ ok: true, json: () => Promise.resolve([]) }),
    ],
    ['an empty catalog', () => Promise.resolve({ ok: true, json: () => Promise.resolve({}) })],
  ] satisfies [string, Reply][])('does not replace a catalog with %s', async (_name, broken) => {
    reply = serves('Good');
    const load = loader({ cache: { maxAgeMs: MINUTE } });
    await load();
    vi.advanceTimersByTime(2 * MINUTE);
    reply = broken;

    await load();
    await afterResponse();

    expect(await load()).toEqual({ title: 'Good' });
  });

  it('does not remember a failure', async () => {
    reply = isDown;
    const load = loader({ cache: {} });
    await expect(load()).rejects.toThrow(/network down/);

    reply = serves('Remote');

    expect(await load()).toEqual({ title: 'Remote' });
  });

  it('keeps locales apart', async () => {
    vi.stubGlobal('fetch', (url: string) => serves(url)());
    const load = createHttpMessageLoader(locale => `https://cdn.example.com/${locale}`, undefined, {
      cache: {},
    });

    await Promise.all([load('en'), load('es')]);

    expect(await load('en')).toEqual({ title: 'https://cdn.example.com/en' });
    expect(await load('es')).toEqual({ title: 'https://cdn.example.com/es' });
  });
});

describe('a fallback', () => {
  it('is served when the remote fails', async () => {
    reply = isDown;

    expect(await loader({ fallback: built('Built') })()).toEqual({ title: 'Built' });
  });

  it('is not preferred to a remote that answers', async () => {
    reply = serves('Remote');

    expect(await loader({ fallback: built('Built') })()).toEqual({ title: 'Remote' });
  });

  it('does not hide the failure of a locale it does not have', async () => {
    reply = isDown;

    await expect(loader({ fallback: { fetchedAt: 0, catalogs: {} } })()).rejects.toThrow(
      /network down/,
    );
  });

  it('renders the first request without waiting, then gives way to the remote', async () => {
    reply = serves('Remote');
    const load = loader({ cache: {}, fallback: built('Built') });

    expect(await load()).toEqual({ title: 'Built' });
    await afterResponse();
    expect(await load()).toEqual({ title: 'Remote' });
  });
});

describe('a shared store', () => {
  it('gives a new process the catalog another one loaded', async () => {
    reply = serves('Remote');
    const { store } = memoryStore({ messages: { title: 'Shared' }, fetchedAt: Date.now() });

    const load = loader({ cache: { store }, fallback: built('Built', MINUTE) });

    expect(await load()).toEqual({ title: 'Shared' });
    expect(requests).toBe(0);
  });

  it('does not bring back a catalog older than the build', async () => {
    reply = isDown;
    const { store } = memoryStore({
      messages: { title: 'Shared' },
      fetchedAt: Date.now() - 10 * MINUTE,
    });

    expect(await loader({ cache: { store }, fallback: built('Built') })()).toEqual({
      title: 'Built',
    });
  });

  it('receives what this process loads', async () => {
    reply = serves('Remote');
    const { store, entries } = memoryStore();

    await loader({ cache: { store } })();
    await afterResponse();

    expect(entries.get(URL_EN)).toEqual({ messages: { title: 'Remote' }, fetchedAt: Date.now() });
  });

  it('is asked before the remote when renewing', async () => {
    reply = serves('Remote');
    const { store, entries } = memoryStore();
    const load = loader({ cache: { store, maxAgeMs: MINUTE } });
    await load();
    vi.advanceTimersByTime(2 * MINUTE);
    entries.set(URL_EN, { messages: { title: 'Shared' }, fetchedAt: Date.now() });

    await load();
    await afterResponse();

    expect(await load()).toEqual({ title: 'Shared' });
    expect(requests).toBe(1);
  });

  it('cannot break or hold up a render', async () => {
    reply = serves('Remote');
    const broken: CatalogStore = {
      get: () => Promise.reject(new Error('no store')),
      set: () => Promise.reject(new Error('no store')),
    };
    expect(await loader({ cache: { store: broken } })()).toEqual({ title: 'Remote' });

    const stuck: CatalogStore = {
      get: () => new Promise(() => undefined),
      set: () => new Promise(() => undefined),
    };
    const pending = loader({ cache: { store: stuck }, fallback: built('Built') })();
    await vi.advanceTimersByTimeAsync(200);
    expect(await pending).toEqual({ title: 'Built' });
  });
});

describe('cloudflareCatalogStore', () => {
  it('round-trips a catalog through the Cache API, under a key fetch never uses', async () => {
    const responses = new Map<string, Response>();
    vi.stubGlobal('caches', {
      default: {
        match: (key: string) => Promise.resolve(responses.get(key)),
        put: (key: string, response: Response) => {
          responses.set(key, response);

          return Promise.resolve();
        },
      },
    });
    const store = cloudflareCatalogStore();
    const entry = { messages: { title: 'Docs' }, fetchedAt: 1 };

    await store.set(URL_EN, entry);

    expect(responses.has(URL_EN)).toBe(false);
    expect(await store.get(URL_EN)).toEqual(entry);
  });

  it('is empty anywhere else', async () => {
    const store = cloudflareCatalogStore();

    await store.set(URL_EN, { messages: {}, fetchedAt: 1 });

    expect(await store.get(URL_EN)).toBeUndefined();
  });
});

describe('the ETag of the remote', () => {
  const TAG = 'W/"abc-1"';
  let sent: (string | null)[];

  /** A remote that answers 304 to its own tag, exactly as it wrote it. */
  const serveTagged = (title: string, tag = TAG): void => {
    vi.stubGlobal('fetch', (_url: string, init?: RequestInit) => {
      const known = new Headers(init?.headers).get('if-none-match');
      sent.push(known);

      return Promise.resolve(
        known === tag
          ? new Response(null, { status: 304 })
          : Response.json({ title }, { headers: { etag: tag } }),
      );
    });
  };

  beforeEach(() => {
    sent = [];
  });

  it('is sent back as it came, and a 304 renews the copy without a download', async () => {
    serveTagged('Remote');
    const { store, entries } = memoryStore();
    const load = loader({ cache: { store } });
    await load();
    await afterResponse();

    vi.advanceTimersByTime(6 * MINUTE);
    expect(await load()).toEqual({ title: 'Remote' });
    await afterResponse();

    expect(sent).toEqual([null, TAG]);
    expect(entries.get(URL_EN)).toEqual({
      messages: { title: 'Remote' },
      fetchedAt: Date.now(),
      etag: TAG,
    });

    // Renewed: no visit asks again until it is old.
    await load();
    await afterResponse();
    expect(sent).toHaveLength(2);
  });

  it('brings the new catalog once the remote has changed', async () => {
    serveTagged('Before');
    const load = loader({ cache: {} });
    await load();
    serveTagged('After', '"abc-2"');

    vi.advanceTimersByTime(6 * MINUTE);
    await load();
    await afterResponse();

    expect(sent).toEqual([null, TAG]);
    expect(await load()).toEqual({ title: 'After' });
  });

  it('is shared through the store, so a new process does not download either', async () => {
    serveTagged('Remote');
    const { store } = memoryStore({
      messages: { title: 'Shared' },
      fetchedAt: Date.now() - 6 * MINUTE,
      etag: TAG,
    });
    const load = loader({ cache: { store } });

    await load();
    await afterResponse();

    expect(sent).toEqual([TAG]);
    expect(await load()).toEqual({ title: 'Shared' });
  });

  it('keeps the headers the application set', async () => {
    const seen: Headers[] = [];
    vi.stubGlobal('fetch', (_url: string, init?: RequestInit) => {
      seen.push(new Headers(init?.headers));

      return Promise.resolve(Response.json({ title: 'Remote' }, { headers: { etag: TAG } }));
    });
    const load = createHttpMessageLoader(
      URL_EN,
      { headers: { authorization: 'Bearer x' } },
      { cache: {} },
    );
    const visit = () => load('en', { waitUntil: work => void background.push(work) });

    await visit();
    vi.advanceTimersByTime(6 * MINUTE);
    await visit();
    await afterResponse();

    expect(seen[1]?.get('authorization')).toBe('Bearer x');
    expect(seen[1]?.get('if-none-match')).toBe(TAG);
  });

  it('is left to the browser there, where the header would need a CORS preflight', async () => {
    serveTagged('Remote');
    vi.stubGlobal('document', {});
    const load = loader({ cache: {} });

    await load();
    vi.advanceTimersByTime(6 * MINUTE);
    await load();
    await afterResponse();

    expect(sent).toEqual([null, null]);
  });
});
