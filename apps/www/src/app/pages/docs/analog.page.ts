import { ChangeDetectionStrategy, Component } from '@angular/core';
import content from 'virtual:etyma-docs/analog';

import { Docs } from '../../components/docs-page';
import { injectAppI18n } from '../../i18n/inject';

@Component({
  selector: 'app-docs-analog-page',
  imports: [Docs],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-docs
      id="analog"
      [content]="content"
      [eyebrow]="t('themes.eyebrow')"
      [heading]="t('themes.title')"
      [lede]="t('themes.lede')"
    />
  `,
})
export default class AnalogDocsPage {
  protected readonly i18n = injectAppI18n();
  protected readonly t = this.i18n.t;
  protected readonly content = content;
}
