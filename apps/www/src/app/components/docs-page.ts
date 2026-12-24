import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';

import type { DocContent } from '../../../vite/docs-content';
import { DOC_PAGES, type DocPageId } from '../content/docs-pages';
import { siteCopy } from '../content/site-copy';
import { injectAppI18n } from '../i18n/inject';
import { injectPageSeo } from '../seo/page-seo';
import { CodeBlock } from './code-block';

/**
 * One page of the documentation: its heading and the navigation in the visitor's language,
 * and the READMEs' own text, which exists in English only and is marked as English.
 */
@Component({
  selector: 'app-docs',
  imports: [RouterLink, CodeBlock],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="docs-layout">
      <aside class="docs-side">
        <nav class="docs-nav" [attr.aria-label]="copy().docs.pages">
          @for (page of pages; track page.id) {
            <a
              [routerLink]="i18n.path(page.path)"
              [attr.aria-current]="page.id === id() ? 'page' : null"
              [attr.data-testid]="'docs-nav-' + page.id"
              >{{ copy().docs.nav[page.id] }}</a
            >
          }
        </nav>
        <nav class="docs-toc" [attr.aria-label]="copy().docs.onThisPage">
          <h2>{{ copy().docs.onThisPage }}</h2>
          @for (section of content().sections; track section.id) {
            <a lang="en" [attr.href]="here() + '#' + section.id">{{ section.text }}</a>
          }
        </nav>
      </aside>

      <div class="docs-main">
        <section class="page-hero compact">
          <p class="eyebrow">{{ eyebrow() }}</p>
          <h1 data-testid="title">{{ heading() }}</h1>
          <p data-testid="lede">{{ lede() }}</p>
        </section>

        <ng-content />

        @if (copy().docs.englishOnly; as note) {
          <p class="docs-note">{{ note }}</p>
        }

        <article class="docs-content" lang="en">
          @for (block of blocks(); track $index) {
            @if (block.kind === 'code') {
              <app-code-block
                [code]="block.code"
                [html]="block.html"
                [label]="heading()"
                [copyLabel]="copy().hero.copy"
                [copiedLabel]="copy().hero.copied"
              />
            } @else {
              <div [innerHTML]="block.trusted"></div>
            }
          }
        </article>
      </div>
    </div>
  `,
})
export class Docs {
  readonly id = input.required<DocPageId>();
  readonly content = input.required<DocContent>();
  readonly eyebrow = input.required<string>();
  readonly heading = input.required<string>();
  readonly lede = input.required<string>();

  private readonly sanitizer = inject(DomSanitizer);

  protected readonly i18n = injectAppI18n();
  protected readonly pages = DOC_PAGES;
  protected readonly copy = computed(() => siteCopy(this.i18n.locale()));

  /** A bare `#section` would resolve against `<base href="/">`, which is the home page. */
  protected readonly here = computed(() => {
    const path = DOC_PAGES.find(page => page.id === this.id())?.path ?? '/docs';

    return this.i18n.path(path);
  });

  protected readonly blocks = computed(() =>
    this.content().blocks.map(block =>
      block.kind === 'code'
        ? block
        : {
            kind: block.kind,
            // The build wrote this HTML from the READMEs; no visitor can put anything in it.
            trusted: this.sanitizer.bypassSecurityTrustHtml(this.localizeLinks(block.html)),
          },
    ),
  );

  constructor() {
    injectPageSeo(() => ({
      title: `${this.heading()} | ${this.i18n.t('seo.siteName')}`,
      description: this.lede(),
    }));
  }

  /** The build writes links to other pages for the source locale. */
  private localizeLinks(html: string): string {
    return html.replace(/href="(\/[^"]*)"/g, (_, path: string) => `href="${this.i18n.path(path)}"`);
  }
}
