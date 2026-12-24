import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { injectI18n } from '@etyma/angular';

import { i18n } from './i18n';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: `
    <p id="locale">{{ etyma.locale() }}</p>
    <a id="link-en" [routerLink]="etyma.path('/docs', 'en')">en</a>
    <a id="link-es" [routerLink]="etyma.path('/docs', 'es')">es</a>
    <button id="switch-en" type="button" (click)="etyma.setLocale('en')">en</button>
    <button id="switch-es" type="button" (click)="etyma.setLocale('es')">es</button>
    <router-outlet />
  `,
})
export class App {
  protected readonly etyma = injectI18n(i18n);
}
