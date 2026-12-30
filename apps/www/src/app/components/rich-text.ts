import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { textParts } from '../content/comparison';

/** A text with its `code` and its [linked words], which go to `href`. */
@Component({
  selector: 'app-rich-text',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (part of parts(); track $index) {
      @switch (part.kind) {
        @case ('code') {
          <code>{{ part.text }}</code>
        }
        @case ('link') {
          <a [href]="href()" target="_blank" rel="noopener">{{ part.text }}</a>
        }
        @default {
          <span>{{ part.text }}</span>
        }
      }
    }
  `,
})
export class RichText {
  readonly text = input.required<string>();
  readonly href = input<string | null>(null);

  protected readonly parts = computed(() => textParts(this.text()));
}
