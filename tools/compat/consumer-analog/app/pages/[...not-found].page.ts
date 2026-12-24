import { Component } from '@angular/core';
import { injectT } from '@etyma/angular';

import { i18n } from '../i18n';

@Component({ selector: 'compat-not-found', template: `<h1>{{ t('notFound.title') }}</h1>` })
export default class NotFoundPage {
  protected readonly t = injectT(i18n);
}
