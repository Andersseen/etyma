import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import content from 'virtual:etyma-docs/messages';

import { Docs } from '../../components/docs-page';
import { MessageExample } from '../../components/message-example';
import { siteCopy } from '../../content/site-copy';
import { injectAppI18n } from '../../i18n/inject';

@Component({
  selector: 'app-docs-messages-page',
  imports: [Docs, MessageExample],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-docs
      id="messages"
      [content]="content"
      eyebrow="MessageFormat 2"
      [heading]="copy().title"
      [lede]="copy().lede"
    >
      <app-message-example [locale]="i18n.locale()">
        <p class="message-fallback">
          <strong>{{ t('docs.fallbackTitle') }}:</strong>&ngsp;
          <span data-testid="fallback">{{ t('docs.sourceOnly') }}</span>
        </p>
      </app-message-example>
    </app-docs>
  `,
})
export default class MessagesDocsPage {
  protected readonly i18n = injectAppI18n();
  protected readonly copy = computed(() => siteCopy(this.i18n.locale()).docs.messages);
  protected readonly t = this.i18n.t;
  protected readonly content = content;
}
