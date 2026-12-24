import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import content from 'virtual:etyma-docs/recipes';

import { Docs } from '../../components/docs-page';
import { siteCopy } from '../../content/site-copy';
import { injectAppI18n } from '../../i18n/inject';

@Component({
  selector: 'app-docs-recipes-page',
  imports: [Docs],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-docs
      id="recipes"
      [content]="content"
      [eyebrow]="copy().eyebrow"
      [heading]="copy().title"
      [lede]="copy().lede"
    />
  `,
})
export default class RecipesDocsPage {
  protected readonly i18n = injectAppI18n();
  protected readonly copy = computed(() => siteCopy(this.i18n.locale()).docs.recipes);
  protected readonly content = content;
}
