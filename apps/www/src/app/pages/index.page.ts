import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { VoltNativeButton } from '@voltui/components';
import {
  MoveHoverDirective,
  MoveInViewDirective,
  MoveLoopDirective,
  MoveTapDirective,
} from 'angular-movement';
import { LmnArrowRightIcon } from 'lumen-icons/arrow-right';
import { LmnCommandLineIcon } from 'lumen-icons/command-line';

import facts from 'virtual:etyma-facts';
import samples from 'virtual:etyma-samples';

import { CodeBlock } from '../components/code-block';
import { CopyButton } from '../components/copy-button';
import { LiveDemo } from '../components/live-demo';
import { RichText } from '../components/rich-text';
import { CLI_EXAMPLE } from '../content/cli-example';
import { COMPARED, COMPARISON_SOURCES, REASON_SOURCES } from '../content/comparison';
import { COMPATIBILITY } from '../content/compatibility';
import { siteCopy } from '../content/site-copy';
import { TYPE_EXAMPLE } from '../content/type-example';
import { injectAppI18n } from '../i18n/inject';
import { injectPageSeo } from '../seo/page-seo';

const REPO_URL = 'https://github.com/Andersseen/etyma';

interface Framework {
  readonly id: keyof typeof COMPATIBILITY;
  readonly name: string;
  readonly install: string;
}

const FRAMEWORKS: readonly Framework[] = [
  { id: 'angular', name: 'Angular', install: 'pnpm add @etyma/core @etyma/angular' },
  {
    id: 'analog',
    name: 'AnalogJS',
    install: 'pnpm add @etyma/core @etyma/angular @etyma/analog',
  },
  { id: 'astro', name: 'Astro', install: 'pnpm add @etyma/core @etyma/astro' },
];

@Component({
  selector: 'app-home-page',
  imports: [
    RouterLink,
    VoltNativeButton,
    MoveHoverDirective,
    MoveInViewDirective,
    MoveLoopDirective,
    MoveTapDirective,
    CodeBlock,
    CopyButton,
    LiveDemo,
    RichText,
    LmnArrowRightIcon,
    LmnCommandLineIcon,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Hero -->
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-backdrop" aria-hidden="true">
        <div
          class="hero-aurora"
          [moveLoop]="auroraFrames"
          moveLoopType="reverse"
          moveDuration="18s"
          moveEasing="ease-in-out"
        ></div>
        <div class="hero-grid"></div>
        @for (glyph of glyphs; track glyph.char) {
          <span
            class="hero-glyph"
            [style.--x]="glyph.x"
            [style.--y]="glyph.y"
            [moveLoop]="{ y: [0, -18] }"
            moveLoopType="reverse"
            moveDuration="7s"
            moveEasing="ease-in-out"
            [moveDelay]="glyph.delay"
            >{{ glyph.char }}</span
          >
        }
      </div>

      <div class="hero-copy">
        <a class="hero-badge" [href]="releasesUrl" target="_blank" rel="noopener">
          <span
            class="hero-badge-dot"
            aria-hidden="true"
            moveLoop="pulse"
            moveDuration="2200"
          ></span>
          Etyma {{ version }} · {{ copy().hero.releaseNotes }}
          <lmn-arrow-right [size]="14" />
        </a>

        <h1 id="hero-title" data-testid="title">
          @for (line of titleLines(); track $index; let last = $last) {
            <span class="hero-line" [class.hero-line-accent]="last" [style.--i]="$index">{{
              line
            }}</span
            >{{ last ? '' : ' ' }}
          }
        </h1>

        <p class="hero-lede" data-testid="lede">{{ copy().hero.lede }}</p>

        <div class="hero-actions">
          <a
            voltButton
            size="lg"
            [routerLink]="i18n.path('/docs')"
            data-testid="hero-primary"
            moveWhileHover="lift"
            moveWhileTap="press"
          >
            {{ copy().hero.guide }}
            <lmn-arrow-right [size]="20" />
          </a>
          <a
            voltButton
            variant="outline"
            size="lg"
            [attr.href]="i18n.path('/') + '#comparison'"
            moveWhileHover="lift"
            moveWhileTap="press"
          >
            {{ copy().hero.comparison }}
          </a>
        </div>

        <div class="install-pill" data-testid="install">
          <span aria-hidden="true">$</span>
          <code tabindex="0" role="group" [attr.aria-label]="copy().compatibility.install">{{
            installCommand
          }}</code>
          <app-copy-button
            [text]="installCommand"
            [label]="copy().hero.copy"
            [copiedLabel]="copy().hero.copied"
          />
        </div>
      </div>

      <div class="hero-demo">
        <app-live-demo [locale]="i18n.locale()" />
        <p class="hero-demo-hint">{{ copy().hero.demoHint }}</p>
      </div>
    </section>

    <section class="section split" id="types" aria-labelledby="types-title">
      <div moveInView="fade-up">
        <h2 id="types-title">{{ copy().types.title }}</h2>
        <p>{{ copy().types.body }}</p>
      </div>
      <div class="editor" moveInView="fade-left">
        <div class="editor-tab"><span>checkout.ts</span></div>
        <pre
          tabindex="0"
          role="group"
          [attr.aria-label]="copy().types.example"
        ><code>@for (line of typeLines; track $index) {<span class="editor-line" [class.has-error]="line.error"><span class="editor-no" aria-hidden="true">{{ $index + 1 }}</span><span [class.squiggle]="line.error">{{ line.code }}</span>@if (line.error) {<span class="editor-error">{{ line.error }}</span>}</span>}</code></pre>
      </div>
    </section>

    <section class="section split" id="urls" aria-labelledby="urls-title">
      <div moveInView="fade-up">
        <h2 id="urls-title">{{ copy().urls.title }}</h2>
        <p>{{ copy().urls.body }}</p>
      </div>
      <app-code-block
        moveInView="fade-left"
        data-testid="response"
        [code]="response.code"
        [html]="response.html"
        [label]="copy().urls.example"
        [copyLabel]="copy().hero.copy"
        [copiedLabel]="copy().hero.copied"
      />
    </section>

    <section class="section split" id="cli" aria-labelledby="cli-title">
      <div moveInView="fade-up">
        <h2 id="cli-title">{{ copy().cli.title }}</h2>
        <p>{{ copy().cli.body }}</p>
      </div>
      <div class="terminal" moveInView="fade-left">
        <div class="terminal-bar" aria-hidden="true">
          <i></i><i></i><i></i>
          <span><lmn-command-line [size]="14" /> ci.sh</span>
        </div>
        <pre><code><span class="tok-dim"># "docs.sourceOnly" has no translation on purpose: the guide shows the fallback with it</span>
<span class="tok-prompt">$</span> {{ cliCommand }}
@for (line of cliOutput; track $index) {<span [class.tok-err]="line.startsWith('ERROR') || line.startsWith('✗')">{{ line }}
</span>}</code></pre>
      </div>
    </section>

    <section class="section" id="compatibility" aria-labelledby="compatibility-title">
      <div class="section-heading" moveInView="fade-up">
        <h2 id="compatibility-title">{{ copy().compatibility.title }}</h2>
        <p>{{ copy().compatibility.body }}</p>
      </div>

      <ul class="framework-grid">
        @for (framework of frameworks; track framework.id) {
          <li class="framework" moveInView="fade-up">
            <h3>{{ framework.name }}</h3>
            <p>{{ compatibility[framework.id] }}</p>
            <div class="install-pill wide">
              <span aria-hidden="true">$</span>
              <code
                tabindex="0"
                role="group"
                [attr.aria-label]="copy().compatibility.install + ' ' + framework.name"
                >{{ framework.install }}</code
              >
              <app-copy-button
                [text]="framework.install"
                [label]="copy().hero.copy"
                [copiedLabel]="copy().hero.copied"
              />
            </div>
            <a class="text-link" [routerLink]="i18n.path('/docs/' + framework.id)">
              {{ copy().docs.titles[framework.id] }} <lmn-arrow-right [size]="16" />
            </a>
          </li>
        }
      </ul>

      <a class="text-link section-link" [href]="stabilityUrl" target="_blank" rel="noopener">
        {{ copy().compatibility.stability }}
      </a>
    </section>

    <section class="section" id="comparison" aria-labelledby="comparison-title">
      <div class="section-heading" moveInView="fade-up">
        <h2 id="comparison-title">{{ copy().comparison.title }}</h2>
        <p>{{ copy().comparison.body }}</p>
      </div>

      <!-- Focusable, because on a narrow screen it scrolls and the keyboard has to reach it. -->
      <div class="comparison" role="group" tabindex="0" aria-labelledby="comparison-title">
        <table>
          <thead>
            <tr>
              <td></td>
              @for (name of compared; track name) {
                <th scope="col">{{ name }}</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (row of copy().comparison.rows; track $index; let index = $index) {
              <tr>
                <th scope="row">{{ row.feature }}</th>
                @for (cell of row.cells; track $index) {
                  <td><app-rich-text [text]="cell" [href]="sources[index]?.[$index] ?? null" /></td>
                }
              </tr>
            }
          </tbody>
        </table>
      </div>

      <div class="reasons">
        <h3>{{ copy().comparison.reasonsTitle }}</h3>
        <ul>
          @for (reason of copy().comparison.reasons; track $index) {
            <li><app-rich-text [text]="reason" [href]="reasonSources[$index] ?? null" /></li>
          }
        </ul>
      </div>

      <a
        voltButton
        size="lg"
        class="section-link"
        [routerLink]="i18n.path('/docs')"
        data-testid="cta-docs"
        moveWhileHover="lift"
        moveWhileTap="press"
      >
        {{ copy().hero.guide }}
        <lmn-arrow-right [size]="20" />
      </a>
    </section>
  `,
})
export default class HomePage {
  protected readonly i18n = injectAppI18n();
  protected readonly t = this.i18n.t;
  protected readonly copy = computed(() => siteCopy(this.i18n.locale()));

  protected readonly version = facts.version;
  protected readonly compatibility = COMPATIBILITY;
  protected readonly releasesUrl = `${REPO_URL}/releases`;
  protected readonly stabilityUrl = `${REPO_URL}/blob/main/V1.md`;
  protected readonly installCommand = 'pnpm add @etyma/core @etyma/angular';
  protected readonly frameworks = FRAMEWORKS;
  protected readonly response = samples.response;
  protected readonly compared = COMPARED;
  protected readonly sources = COMPARISON_SOURCES;
  protected readonly reasonSources = REASON_SOURCES;

  /** The slow drift of the hero glow: out to the far pose and back. */
  protected readonly auroraFrames = {
    x: [0, 60],
    y: [0, 48],
    rotate: [0, 6],
    scale: [1, 1.08],
  };

  /** One word per script, drifting behind the hero. Decorative only. */
  protected readonly glyphs = [
    { char: 'Hola', x: '47%', y: '88%', delay: 0 },
    { char: 'Привіт', x: '86%', y: '6%', delay: 4000 },
    { char: 'Bonjour', x: '2%', y: '92%', delay: 8000 },
    { char: 'こんにちは', x: '50%', y: '10%', delay: 2000 },
    { char: 'مرحبا', x: '94%', y: '86%', delay: 6000 },
    { char: 'Hallo', x: '30%', y: '4%', delay: 10000 },
  ];

  /** The lines of the title, revealed one by one; the last carries the accent. */
  protected readonly titleLines = computed(() => this.copy().hero.title.split('\n'));

  protected readonly typeLines = TYPE_EXAMPLE;
  protected readonly cliCommand = CLI_EXAMPLE.command.join('\n');
  protected readonly cliOutput = CLI_EXAMPLE.output;

  constructor() {
    injectPageSeo(() => {
      const copy = this.copy();
      const title = `${this.t('seo.siteName')} — ${copy.footer.tagline}`;

      return {
        title,
        description: copy.seo.description,
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'SoftwareSourceCode',
            name: 'Etyma',
            description: copy.seo.description,
            codeRepository: REPO_URL,
            programmingLanguage: 'TypeScript',
            runtimePlatform: ['Angular', 'AnalogJS', 'Astro'],
            license: 'https://opensource.org/licenses/MIT',
            inLanguage: this.i18n.locale(),
          },
        ],
      };
    });
  }
}
