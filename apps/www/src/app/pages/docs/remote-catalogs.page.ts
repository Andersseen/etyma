import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import content from 'virtual:etyma-docs/remote-catalogs';

import { Docs } from '../../components/docs-page';
import { siteCopy } from '../../content/site-copy';
import { injectAppI18n } from '../../i18n/inject';

@Component({
  selector: 'app-docs-remote-catalogs-page',
  imports: [Docs],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-docs
      id="remote-catalogs"
      [content]="content"
      eyebrow="&#64;etyma/core · &#64;etyma/tooling"
      [heading]="copy().title"
      [lede]="copy().lede"
    />
  `,
})
export default class RemoteCatalogsDocsPage {
  protected readonly i18n = injectAppI18n();
  protected readonly copy = computed(() => siteCopy(this.i18n.locale()).docs.remote);
  protected readonly content = content;
}
