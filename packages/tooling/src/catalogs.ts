import type { CatalogFallback } from '@etyma/core';

/**
 * The catalogs this application was built with.
 *
 * `etymaCatalogSnapshot` replaces this module in the server build with the catalogs it
 * downloaded. Everywhere else - the browser, the dev server, a unit test - it stays as
 * written here, with none.
 */
const catalogs: CatalogFallback = { fetchedAt: 0, catalogs: {} };

export default catalogs;
