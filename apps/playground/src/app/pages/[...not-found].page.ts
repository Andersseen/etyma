import type { RouteMeta } from '@analogjs/router';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { notFoundPage } from '@etyma/analog';

import { injectAppI18n } from '../i18n/inject';

export const routeMeta: RouteMeta = { canActivate: [notFoundPage] };

@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 data-testid="title">{{ t('notFound.title') }}</h1>
    <p>{{ t('notFound.body') }}</p>
    <p>
      <a [routerLink]="i18n.path('/')" data-testid="to-home">{{ t('notFound.home') }}</a>
    </p>
  `,
})
export default class NotFoundPage {
  protected readonly i18n = injectAppI18n();
  protected readonly t = this.i18n.t;
}
