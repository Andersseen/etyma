export type DemoLocale = 'en' | 'es' | 'uk';

export interface DemoCatalog {
  readonly label: string;
  readonly greeting: string;
  readonly inbox: string;
  readonly updated: string;
  readonly plan: string;
  readonly order: string;
}

/**
 * The messages the live demo and the documentation's example share. They are written in MessageFormat 2 and formatted by the same
 * `createMessageFormatter` the runtime uses, so what the visitor sees is real output - the
 * Ukrainian `few` / `many` split included.
 */
export const DEMO_CATALOGS: Readonly<Record<DemoLocale, DemoCatalog>> = {
  en: {
    label: 'EN',
    greeting: 'Welcome back, {$name}!',
    inbox: `.input {$count :number}
.match $count
one {{You have {$count} new message}}
*   {{You have {$count} new messages}}`,
    updated: 'Updated {$when :date style=long}',
    plan: 'Pro plan · {$price :currency currency=EUR}/month',
    order: `.input {$state :string}
.match $state
shipped   {{Your order is on its way}}
delivered {{Your order has arrived}}
*         {{We are preparing your order}}`,
  },
  es: {
    label: 'ES',
    greeting: '¡Hola de nuevo, {$name}!',
    inbox: `.input {$count :number}
.match $count
one {{Tienes {$count} mensaje nuevo}}
*   {{Tienes {$count} mensajes nuevos}}`,
    updated: 'Actualizado el {$when :date style=long}',
    plan: 'Plan Pro · {$price :currency currency=EUR}/mes',
    order: `.input {$state :string}
.match $state
shipped   {{Tu pedido está en camino}}
delivered {{Tu pedido ha llegado}}
*         {{Estamos preparando tu pedido}}`,
  },
  uk: {
    label: 'UK',
    greeting: 'З поверненням, {$name}!',
    inbox: `.input {$count :number}
.match $count
one  {{У вас {$count} нове повідомлення}}
few  {{У вас {$count} нові повідомлення}}
many {{У вас {$count} нових повідомлень}}
*    {{У вас {$count} нового повідомлення}}`,
    updated: 'Оновлено {$when :date style=long}',
    plan: 'План Pro · {$price :currency currency=EUR}/міс.',
    order: `.input {$state :string}
.match $state
shipped   {{Ваше замовлення в дорозі}}
delivered {{Ваше замовлення доставлено}}
*         {{Ми готуємо ваше замовлення}}`,
  },
};

/** A page's language, when there are messages in it. */
export const demoLocale = (locale: string): DemoLocale =>
  Object.hasOwn(DEMO_CATALOGS, locale) ? (locale as DemoLocale) : 'en';
