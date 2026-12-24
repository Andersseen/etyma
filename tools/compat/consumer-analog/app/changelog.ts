import { Component } from '@angular/core';
import { injectT } from '@etyma/angular';

import { i18n } from './i18n';

/** Registered with `withExtraRoutes()` rather than as a page file. */
@Component({ selector: 'compat-changelog', template: `<h1>{{ t('changelog.title') }}</h1>` })
export class Changelog {
  protected readonly t = injectT(i18n);
}
