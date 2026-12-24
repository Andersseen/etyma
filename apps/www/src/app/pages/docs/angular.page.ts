import { ChangeDetectionStrategy, Component } from '@angular/core';
import content from 'virtual:etyma-docs/angular';

import { Docs } from '../../components/docs-page';
import { injectAppI18n } from '../../i18n/inject';

@Component({
  selector: 'app-docs-angular-page',
  imports: [Docs],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-docs
      id="angular"
      [content]="content"
      [eyebrow]="t('button.eyebrow')"
      [heading]="t('button.title')"
      [lede]="t('button.lede')"
    />
  `,
})
export default class AngularDocsPage {
  protected readonly i18n = injectAppI18n();
  protected readonly t = this.i18n.t;
  protected readonly content = content;
}
