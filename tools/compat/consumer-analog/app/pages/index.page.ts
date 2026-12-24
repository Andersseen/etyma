import { Component } from '@angular/core';
import { injectT } from '@etyma/angular';

import { i18n } from '../i18n';

@Component({ selector: 'compat-home', template: `<h1>{{ t('home.title') }}</h1>` })
export default class HomePage {
  protected readonly t = injectT(i18n);
}
