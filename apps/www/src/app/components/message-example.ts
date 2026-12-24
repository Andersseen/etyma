import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { createMessageFormatter, type Locale } from '@etyma/core';

import { DEMO_CATALOGS, demoLocale } from '../content/demo-messages';
import { siteCopy } from '../content/site-copy';

const formatter = createMessageFormatter();

/** Counts that take three different plural forms in Ukrainian and two in English. */
const COUNTS = [
  { id: 'one', count: 1 },
  { id: 'few', count: 3 },
  { id: 'many', count: 12 },
] as const;

/** Noon UTC is the same calendar day in every time zone a server or visitor is likely in. */
const WHEN = new Date(Date.UTC(2026, 9, 26, 12));

/** What one real message turns into, in the language of the page. */
@Component({
  selector: 'app-message-example',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="message-example" aria-labelledby="message-example-title">
      <h2 id="message-example-title">{{ copy().title }}</h2>
      <p>{{ copy().body }}</p>
      <div class="message-example-grid">
        <pre
          tabindex="0"
          role="group"
          [attr.aria-label]="copy().title"
        ><code>{{ source() }}</code></pre>
        <ul>
          @for (line of plurals(); track line.id) {
            <li>
              <code>count: {{ line.count }}</code>
              <span [attr.data-testid]="'plural-' + line.id">{{ line.text }}</span>
            </li>
          }
          <li>
            <code>state: 'shipped'</code>
            <span data-testid="select">{{ order() }}</span>
          </li>
          <li>
            <code>when: Date</code>
            <span data-testid="date">{{ updated() }}</span>
          </li>
        </ul>
      </div>
      <ng-content />
    </section>
  `,
})
export class MessageExample {
  readonly locale = input.required<Locale>();

  private readonly language = computed(() => demoLocale(this.locale()));

  protected readonly copy = computed(() => siteCopy(this.locale()).docs.example);
  protected readonly source = computed(() => DEMO_CATALOGS[this.language()].inbox);
  protected readonly plurals = computed(() =>
    COUNTS.map(({ id, count }) => ({ id, count, text: this.format('inbox', { count }) })),
  );
  protected readonly order = computed(() => this.format('order', { state: 'shipped' }));
  protected readonly updated = computed(() => this.format('updated', { when: WHEN }));

  private format(key: 'inbox' | 'order' | 'updated', params: Record<string, unknown>): string {
    const locale = this.language();

    return formatter.format(locale, key, DEMO_CATALOGS[locale][key], params as never);
  }
}
