import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import content from 'virtual:etyma-docs/cli';

import { Docs } from '../../components/docs-page';
import { siteCopy } from '../../content/site-copy';
import { injectAppI18n } from '../../i18n/inject';

@Component({
  selector: 'app-docs-cli-page',
  imports: [Docs],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-docs
      id="cli"
      [content]="content"
      eyebrow="&#64;etyma/cli"
      [heading]="copy().title"
      [lede]="copy().lede"
    />
  `,
})
export default class CliDocsPage {
  protected readonly i18n = injectAppI18n();
  protected readonly copy = computed(() => siteCopy(this.i18n.locale()).docs.cli);
  protected readonly content = content;
}
