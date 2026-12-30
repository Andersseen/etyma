import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type ElementRef,
  signal,
  viewChild,
} from '@angular/core';
import { VoltNativeButton } from '@voltui/components';
import { LmnMagnifyingGlassIcon } from 'lumen-icons/magnifying-glass';
import { LmnXMarkIcon } from 'lumen-icons/x-mark';

import { searchDocs, type DocSection } from '../content/docs-search';
import { siteCopy } from '../content/site-copy';
import { injectAppI18n } from '../i18n/inject';

/**
 * Search over the documentation, in the browser. The build writes the index, and it is
 * downloaded the first time somebody opens the search.
 */
@Component({
  selector: 'app-docs-search',
  imports: [VoltNativeButton, LmnMagnifyingGlassIcon, LmnXMarkIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      voltButton
      variant="outline"
      type="button"
      class="docs-search-open"
      data-testid="docs-search-open"
      (click)="open()"
    >
      <lmn-magnifying-glass [size]="16" />
      {{ copy().search.open }}
    </button>

    <dialog
      #dialog
      class="docs-search"
      [attr.aria-label]="copy().search.label"
      (click)="closeOutside($event)"
    >
      <div class="docs-search-box">
        <div class="docs-search-head">
          <input
            type="search"
            autocomplete="off"
            spellcheck="false"
            data-testid="docs-search-input"
            [attr.aria-label]="copy().search.label"
            [attr.placeholder]="copy().search.label"
            [value]="query()"
            (input)="search($event)"
          />
          <button
            voltButton
            variant="ghost"
            size="icon"
            type="button"
            [attr.aria-label]="copy().search.close"
            (click)="dialog.close()"
          >
            <lmn-x-mark [size]="20" />
          </button>
        </div>

        <p class="docs-search-status" role="status">{{ status() }}</p>

        <ul>
          @for (result of results(); track result.section.path + '#' + result.section.id) {
            <li>
              <a
                [attr.href]="i18n.path(result.section.path) + '#' + result.section.id"
                (click)="dialog.close()"
              >
                <small>{{ copy().nav[result.section.page] }}</small>
                <strong lang="en">{{ result.section.heading }}</strong>
                <span lang="en"
                  >{{ result.excerpt[0] }}<mark>{{ result.excerpt[1] }}</mark
                  >{{ result.excerpt[2] }}</span
                >
              </a>
            </li>
          }
        </ul>
      </div>
    </dialog>
  `,
})
export class DocsSearch {
  protected readonly i18n = injectAppI18n();
  protected readonly copy = computed(() => siteCopy(this.i18n.locale()).docs);
  protected readonly query = signal('');
  protected readonly results = computed(() => searchDocs(this.sections() ?? [], this.query()));
  protected readonly status = computed(() => {
    const { results, none, failed } = this.copy().search;

    if (this.failed()) {
      return failed;
    }

    if (this.sections() === undefined || this.query().trim() === '') {
      return '';
    }

    const count = this.results().length;

    return count === 0 ? none : `${results}: ${String(count)}`;
  });

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly sections = signal<readonly DocSection[] | undefined>(undefined);
  private readonly failed = signal(false);

  protected async open(): Promise<void> {
    this.dialog().nativeElement.showModal();

    if (this.sections() !== undefined) {
      return;
    }

    try {
      this.failed.set(false);
      this.sections.set((await import('virtual:etyma-search')).default);
    } catch {
      this.failed.set(true);
    }
  }

  protected search(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  /** The box fills the dialog, so a click on the dialog itself is a click on the backdrop. */
  protected closeOutside(event: Event): void {
    if (event.target === event.currentTarget) {
      this.dialog().nativeElement.close();
    }
  }
}
