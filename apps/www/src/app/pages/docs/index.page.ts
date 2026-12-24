import { ChangeDetectionStrategy, Component } from '@angular/core';
import content from 'virtual:etyma-docs/guide';

import { Docs } from '../../components/docs-page';
import { injectAppI18n } from '../../i18n/inject';

@Component({
  selector: 'app-docs-guide-page',
  imports: [Docs],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-docs
      id="guide"
      [content]="content"
      [eyebrow]="t('docs.eyebrow')"
      [heading]="t('docs.title')"
      [lede]="t('docs.lede')"
    />
  `,
})
export default class GuideDocsPage {
  protected readonly i18n = injectAppI18n();
  protected readonly t = this.i18n.t;
  protected readonly content = content;
}
