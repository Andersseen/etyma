import { createLocaleRouter } from '@etyma/core';
import { defineEventHandler, sendRedirect } from 'h3';

import { I18N_PROJECT } from '../../app/i18n/project';

/** Pages that changed address, by the path they have in the source locale. */
const MOVED: Readonly<Record<string, string>> = {
  '/docs/button': '/docs/angular',
  '/docs/themes': '/docs/analog',
};

const router = createLocaleRouter(I18N_PROJECT);

/** Keeps links to a page's old address working, in whichever language they were written. */
export default defineEventHandler(event => {
  const [pathname = '', query] = event.path.split('?');
  const target = MOVED[router.strip(pathname)];

  if (target !== undefined) {
    const location = router.localize(target, router.localeOf(pathname));

    return sendRedirect(event, query === undefined ? location : `${location}?${query}`, 301);
  }

  return undefined;
});
