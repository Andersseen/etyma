import { Component } from '@angular/core';
import { injectT } from '@etyma/angular';

import { i18n } from '../../i18n';

@Component({ selector: 'compat-docs', template: `<h1>{{ t('docs.title') }}</h1>` })
export default class DocsPage {
  protected readonly t = injectT(i18n);
}
