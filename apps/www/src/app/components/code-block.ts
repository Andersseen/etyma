import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

import { CopyButton } from './copy-button';

/**
 * A code sample with a copy button.
 *
 * The colours are in the HTML the server sends: the build ran the highlighter, so the browser
 * downloads none, and a reader without scripts sees the same thing.
 */
@Component({
  selector: 'app-code-block',
  imports: [CopyButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="code-frame">
      <app-copy-button [text]="code()" [label]="copyLabel()" [copiedLabel]="copiedLabel()" />
      <!-- Focusable, because a long line scrolls and the keyboard has to reach it. -->
      <pre
        role="group"
        tabindex="0"
        [attr.aria-label]="label()"
      ><code [innerHTML]="trusted()"></code></pre>
    </div>
  `,
})
export class CodeBlock {
  readonly code = input.required<string>();
  /** `code` with its colours, from one of the modules `vite/site.ts` provides. */
  readonly html = input.required<string>();
  readonly label = input('Code');
  readonly copyLabel = input('Copy');
  readonly copiedLabel = input('Copied');

  private readonly sanitizer = inject(DomSanitizer);

  /** Written by the build from files of this repository; no visitor can put anything in it. */
  protected readonly trusted = computed(() => this.sanitizer.bypassSecurityTrustHtml(this.html()));
}
