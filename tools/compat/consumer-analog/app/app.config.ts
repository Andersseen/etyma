import { provideContent, withMarkdownRenderer } from '@analogjs/content';
import { provideFileRouter, withExtraRoutes } from '@analogjs/router';
import { provideHttpClient, withFetch } from '@angular/common/http';
import type { ApplicationConfig } from '@angular/core';
import { provideClientHydration } from '@angular/platform-browser';
import { provideEtymaAnalog, withLocalizedRoutes } from '@etyma/analog';
import { provideEtyma } from '@etyma/angular';

// Per fixture: Analog 3 registers Markdown pages through a router feature, Analog 2 always.
import { contentRoutes } from '../../content-routes';
import { Changelog } from './changelog';
import { i18n } from './i18n';

export const appConfig: ApplicationConfig = {
  providers: [
    provideFileRouter(
      withLocalizedRoutes(),
      withExtraRoutes([{ path: 'changelog', component: Changelog }]),
      ...contentRoutes,
    ),
    provideHttpClient(withFetch()),
    provideContent(withMarkdownRenderer()),
    provideClientHydration(),
    provideEtyma(i18n),
    provideEtymaAnalog(),
  ],
};
