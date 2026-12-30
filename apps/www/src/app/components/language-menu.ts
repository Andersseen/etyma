import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { VoltNativeButton } from '@voltui/components';
import { LmnChevronDownIcon } from 'lumen-icons/chevron-down';
import { LmnGlobeAltIcon } from 'lumen-icons/globe-alt';

import { injectAppI18n } from '../i18n/inject';
import { injectLocaleLinks } from '../i18n/locale-links';

/**
 * The header's language switcher: a button that shows a list of links.
 *
 * Not a `role="menu"`, whose items are commands: these are links to other pages. The list is
 * always in the document, so it is in the server's HTML too.
 */
@Component({
  selector: 'app-language-menu',
  imports: [RouterLink, VoltNativeButton, LmnChevronDownIcon, LmnGlobeAltIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(keydown.escape)': 'close()',
    '(focusout)': 'leave($event)',
    '(document:click)': 'clickedAt($event)',
  },
  template: `
    <button
      #trigger
      voltButton
      variant="outline"
      size="sm"
      type="button"
      class="language-trigger"
      aria-controls="language-list"
      [attr.aria-expanded]="open()"
      data-testid="language-trigger"
      (click)="open.set(!open())"
    >
      <lmn-globe-alt [size]="16" />
      <span class="sr-only">{{ i18n.t('nav.language') }}: </span>
      <span class="hidden sm:inline">{{ name() }}</span>
      <span class="uppercase sm:hidden">{{ i18n.locale() }}</span>
      <lmn-chevron-down [size]="16" />
    </button>
    <ul id="language-list" class="language-menu language-list" [hidden]="!open()">
      @for (link of links(); track link.locale) {
        <li>
          <a
            [routerLink]="link.url"
            [attr.hreflang]="link.locale"
            [attr.lang]="link.locale"
            [attr.aria-current]="link.current ? 'true' : null"
            [attr.data-testid]="'switch-' + link.locale"
            (click)="open.set(false)"
            >{{ link.name }}</a
          >
        </li>
      }
    </ul>
  `,
})
export class LanguageMenu {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly trigger = viewChild.required<string, ElementRef<HTMLElement>>('trigger', {
    read: ElementRef,
  });

  protected readonly i18n = injectAppI18n();
  protected readonly links = injectLocaleLinks();
  protected readonly open = signal(false);
  protected readonly name = computed(() => this.links().find(({ current }) => current)?.name);

  protected close(): void {
    if (this.open()) {
      this.open.set(false);
      this.trigger().nativeElement.focus();
    }
  }

  /** Tab past the last link closes the list, which would otherwise cover the page. */
  protected leave({ relatedTarget }: FocusEvent): void {
    if (relatedTarget instanceof Node && !this.host.nativeElement.contains(relatedTarget)) {
      this.open.set(false);
    }
  }

  protected clickedAt({ target }: Event): void {
    if (!(target instanceof Node) || !this.host.nativeElement.contains(target)) {
      this.open.set(false);
    }
  }
}
