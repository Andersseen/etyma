import { Component } from '@angular/core';
import type { RouteMeta } from '@analogjs/router';
import { notFoundPage } from '@etyma/analog';
import { injectT } from '@etyma/angular';

import { i18n } from '../i18n';

export const routeMeta: RouteMeta = { canActivate: [notFoundPage] };

@Component({ selector: 'compat-not-found', template: `<h1>{{ t('notFound.title') }}</h1>` })
export default class NotFoundPage {
  protected readonly t = injectT(i18n);
}
