import { EtymaError, type CatalogFallback, type MessageSource } from '@etyma/core';

import {
  DEFAULT_TIMEOUT_MS,
  fetchRemoteCatalogs,
  LOCALE_PLACEHOLDER,
  resolveTemplateUrl,
} from './remote-catalogs.js';

export interface EtymaCatalogSnapshotOptions {
  /** A URL template containing `{locale}`, as in `etymaRemoteValidation`. */
  readonly remote: string;
  /** Every locale to download, the source locale included. */
  readonly locales: readonly string[];
  /** Per-request timeout in milliseconds, covering a stalled body too. Defaults to 10 000. */
  readonly timeout?: number;
}

/** Declared structurally, like `EtymaContractPlugin`, so this package never imports `vite`. */
export interface EtymaCatalogSnapshotPlugin {
  readonly name: string;
  readonly enforce: 'pre';
  readonly apply: 'build';
  resolveId(id: string): string | undefined;
  load(id: string, options?: { readonly ssr?: boolean }): Promise<string> | undefined;
}

const MODULE = '@etyma/tooling/catalogs';
const RESOLVED = `\0${MODULE}`;

/**
 * Downloads every catalog during `vite build` and compiles it into the server bundle, as the
 * default export of `@etyma/tooling/catalogs`.
 *
 * What a server falls back to when the remote does not answer, and what its first render uses
 * instead of waiting. The browser bundle gets an empty module: a page already carries the
 * catalogs it was rendered with. The dev server gets one too, so an edit shows on reload.
 *
 * A build that cannot download a catalog fails, rather than ship a site with no safety net.
 */
export function etymaCatalogSnapshot(
  options: EtymaCatalogSnapshotOptions,
): EtymaCatalogSnapshotPlugin {
  const { remote, locales, timeout = DEFAULT_TIMEOUT_MS } = options;

  if (!remote.includes(LOCALE_PLACEHOLDER)) {
    throw configError(
      `\`remote\` must be a URL template containing "${LOCALE_PLACEHOLDER}". Got "${remote}".`,
    );
  }

  const targets = locales.map(locale => {
    const resolved = resolveTemplateUrl(remote, locale);

    if ('error' in resolved) {
      throw configError(`\`remote\` ${resolved.error}`);
    }

    return { locale, url: resolved.url };
  });

  // One download per plugin instance: a build may bundle the server more than once, and every
  // bundle has to carry the same catalogs.
  let snapshot: Promise<string> | undefined;

  const download = async (): Promise<string> => {
    const results = await fetchRemoteCatalogs(targets, timeout);
    const broken = results.filter(({ error }) => error !== undefined);

    if (broken.length > 0) {
      throw configError(
        `could not download ${broken.map(({ url, error }) => `${url} (${error})`).join(', ')}.`,
      );
    }

    return moduleOf({
      fetchedAt: Date.now(),
      catalogs: Object.fromEntries(
        results.map(({ locale, data }) => [locale, data as MessageSource]),
      ),
    });
  };

  return {
    name: 'etyma-catalog-snapshot',
    enforce: 'pre',
    apply: 'build',
    resolveId: id => (id === MODULE ? RESOLVED : undefined),
    load(id, loadOptions) {
      if (id !== RESOLVED) {
        return undefined;
      }

      return loadOptions?.ssr === true
        ? (snapshot ??= download())
        : Promise.resolve(moduleOf({ fetchedAt: 0, catalogs: {} }));
    },
  };
}

/** `JSON.parse` of a string: engines parse it faster than an object literal of this size. */
function moduleOf(catalogs: CatalogFallback): string {
  return `export default JSON.parse(${JSON.stringify(JSON.stringify(catalogs))});`;
}

function configError(message: string): EtymaError {
  return new EtymaError(`etymaCatalogSnapshot: ${message}`);
}
