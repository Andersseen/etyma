import type { RouteMeta } from '@analogjs/router';
import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { notFoundPage } from '@etyma/analog';
import { LmnArrowLeftIcon } from 'lumen-icons/arrow-left';

import { siteCopy } from '../content/site-copy';
import { injectAppI18n } from '../i18n/inject';
import { injectPageSeo } from '../seo/page-seo';

export const routeMeta: RouteMeta = { canActivate: [notFoundPage] };

@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink, LmnArrowLeftIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="page-hero compact">
      <p class="eyebrow">404</p>
      <h1 data-testid="title">{{ copy().title }}</h1>
      <p>{{ copy().body }}</p>
    </section>

    <a class="text-link" [routerLink]="i18n.path('/')" data-testid="to-home">
      <lmn-arrow-left [size]="16" />{{ copy().home }}
    </a>
  `,
})
export default class NotFoundPage {
  protected readonly i18n = injectAppI18n();
  protected readonly copy = computed(() => siteCopy(this.i18n.locale()).notFound);

  constructor() {
    injectPageSeo(() => ({
      title: `${this.copy().title} | ${this.i18n.t('seo.siteName')}`,
      description: this.copy().body,
    }));
  }
}
