import type { Locale } from '@etyma/core';

import type { DocPageId } from './docs-pages';

/**
 * Landing-page copy that is not in the Glossa catalog yet.
 *
 * Glossa owns every runtime catalog, but this environment cannot publish to it, so the copy
 * added with the landing redesign lives here until it moves there. `satisfies` makes a
 * missing translation a compile error, the same guarantee the generated contract gives the
 * remote keys. `site-copy.glossa.json` holds the same strings in catalog shape, ready to
 * import.
 */
export interface SiteCopy {
  readonly seo: { readonly description: string };
  readonly hero: {
    readonly releaseNotes: string;
    readonly getStarted: string;
    readonly copy: string;
    readonly copied: string;
    readonly demoLabel: string;
    readonly demoHint: string;
    readonly countLabel: string;
    readonly matched: string;
    readonly source: string;
    readonly rendered: string;
    readonly userName: string;
  };
  readonly stack: { readonly title: string };
  readonly compare: {
    readonly eyebrow: string;
    readonly title: string;
    readonly body: string;
    readonly before: string;
    readonly after: string;
    readonly rows: readonly { readonly before: string; readonly after: string }[];
  };
  readonly features: {
    readonly mf2Title: string;
    readonly mf2Body: string;
    readonly routesTitle: string;
    readonly routesBody: string;
    readonly remoteTitle: string;
    readonly remoteBody: string;
    readonly signalsTitle: string;
    readonly signalsBody: string;
  };
  readonly types: {
    readonly body: string;
    /** Names the example for a screen reader. */
    readonly example: string;
  };
  readonly start: {
    readonly eyebrow: string;
    readonly title: string;
    readonly body: string;
    readonly install: string;
    readonly define: string;
    readonly use: string;
    readonly docs: string;
  };
  readonly packages: {
    readonly npm: string;
    readonly descriptions: Readonly<Record<PackageName, string>>;
  };
  readonly faq: {
    readonly eyebrow: string;
    readonly title: string;
    readonly items: readonly { readonly question: string; readonly answer: string }[];
  };
  readonly docs: {
    readonly pages: string;
    readonly onThisPage: string;
    /** Says that the page goes on in English; `null` in English. */
    readonly englishOnly: string | null;
    readonly nav: Readonly<Record<DocPageId, string>>;
    /** What each page is for, as its heading and its title in a search engine. */
    readonly titles: Readonly<Record<DocPageId, string>>;
    readonly playground: string;
    readonly changelog: string;
    readonly search: {
      readonly open: string;
      readonly label: string;
      readonly results: string;
      readonly none: string;
      readonly failed: string;
      readonly close: string;
    };
    readonly astro: PageLede;
    readonly messages: PageLede;
    readonly remote: PageLede;
    readonly cli: PageLede;
    readonly recipes: PageLede & { readonly eyebrow: string };
    readonly example: { readonly title: string; readonly body: string };
  };
  readonly footer: {
    readonly tagline: string;
    readonly product: string;
    readonly project: string;
    readonly languages: string;
    readonly releases: string;
    readonly license: string;
    readonly issues: string;
  };
  readonly nav: {
    readonly menu: string;
    readonly start: string;
    readonly faq: string;
    readonly darkTheme: string;
    readonly lightTheme: string;
  };
  readonly notFound: { readonly title: string; readonly body: string; readonly home: string };
}

interface PageLede {
  readonly lede: string;
}

export type PackageName = 'core' | 'angular' | 'analog' | 'astro' | 'tooling' | 'cli';

const en: SiteCopy = {
  seo: {
    description:
      'Etyma is a typed i18n toolkit for Angular, AnalogJS and Astro: MessageFormat 2, localized URLs, translated SSR and hydration without a flash of the wrong language.',
  },
  hero: {
    releaseNotes: 'Release notes',
    getStarted: 'Get started',
    copy: 'Copy',
    copied: 'Copied',
    demoLabel: 'Live preview',
    demoHint: 'Real MessageFormat 2, formatted by @etyma/core in this page.',
    countLabel: 'New messages',
    matched: 'Matched variant',
    source: 'inbox.mf2',
    rendered: 'Rendered',
    userName: 'Ada',
  },
  stack: { title: 'Built for the stack you already ship' },
  compare: {
    eyebrow: 'The difference',
    title: 'i18n bugs belong in your editor, not in production.',
    body: 'Most i18n layers fail quietly at runtime. Etyma moves each of those failures to a place where somebody sees it first.',
    before: 'Without Etyma',
    after: 'With Etyma',
    rows: [
      {
        before: 'A typo in a key ships as a blank label.',
        after: 'Unknown keys are TypeScript errors, in code and in Angular templates.',
      },
      {
        before: 'The page flashes English while the locale loads.',
        after: 'SSR transfers the active catalog, so hydration never fetches it again.',
      },
      {
        before: 'Plurals glued together with string concatenation.',
        after: 'MessageFormat 2 plurals that follow the rules of each language.',
      },
      {
        before: 'Hand-written hreflang tags drift away from the routes.',
        after: 'lang, dir, canonical and hreflang follow every navigation.',
      },
      {
        before: 'Catalog drift is reported by your users.',
        after: 'etyma validate fails CI before the drift reaches main.',
      },
    ],
  },
  features: {
    mf2Title: 'MessageFormat 2 built in',
    mf2Body:
      'Plurals, selects, numbers, dates and currencies with the Unicode standard, not a homegrown syntax.',
    routesTitle: 'Localized URLs',
    routesBody:
      '/docs, /es/docs, /uk/docs. The URL decides the language, so links, crawlers and caches agree.',
    remoteTitle: 'Bundled or remote catalogs',
    remoteBody:
      'Import JSON, lazy-load it or fetch it over HTTP. A generated contract keeps remote catalogs typed.',
    signalsTitle: 'Signals, zoneless',
    signalsBody: 'locale(), direction() and ready() are signals. No Zone.js, no subscriptions.',
  },
  types: {
    example: 'TypeScript errors in checkout.ts',
    body: 'Keys, parameter names and parameter types come from your catalog. A mistyped key, a missing variable or a date where a number belongs is a compile error, in code and in Angular templates.',
  },
  start: {
    eyebrow: 'Quick start',
    title: 'From install to translated SSR in three steps.',
    body: 'Pick your framework. The core is the same everywhere; only the adapter changes.',
    install: 'Install',
    define: 'Define',
    use: 'Use',
    docs: 'Read the full guide',
  },
  packages: {
    npm: 'View on npm',
    descriptions: {
      core: 'Catalogs, MessageFormat 2, typed keys and params. No framework required.',
      angular: 'Signal-native injectI18n() and t() in templates. Zoneless by design.',
      analog: 'Localized file routes, locale loading before SSR and a localized head.',
      astro: 'Localized pages and server-rendered messages for Astro 6 and 7.',
      tooling: 'Vite plugins that generate contracts and validate catalogs at build time.',
      cli: 'etyma validate, contract and analyze, made to run in CI.',
    },
  },
  faq: {
    eyebrow: 'FAQ',
    title: 'Questions teams ask before switching.',
    items: [
      {
        question: 'Does Etyma need SSR?',
        answer:
          'No. @etyma/angular works in any Angular application. Localized routes, server rendering and the SEO head come from @etyma/analog when you want them.',
      },
      {
        question: 'Which versions are supported?',
        answer:
          'Angular 21 and 22, AnalogJS 2 and 3, and Astro 6 and 7. Every combination is checked in CI against the published package output.',
      },
      {
        question: 'Can translators work outside the repository?',
        answer:
          'Yes. Catalogs can be served from any HTTP endpoint. This site loads its own from a remote service and still type-checks every key through a generated contract.',
      },
      {
        question: 'Is MessageFormat 2 ready for production?',
        answer:
          'Etyma builds on the Unicode MessageFormat 2 reference implementation. The stable functions are always available; draft ones such as :date and :unit are on by default and can be turned off.',
      },
      {
        question: 'Is it open source?',
        answer:
          'Yes. Etyma is MIT licensed and developed in the open on GitHub. Issues and pull requests are welcome.',
      },
    ],
  },
  docs: {
    pages: 'Documentation',
    onThisPage: 'On this page',
    englishOnly: null,
    nav: {
      guide: 'Getting started',
      angular: 'Angular',
      analog: 'AnalogJS',
      astro: 'Astro',
      messages: 'Messages',
      'remote-catalogs': 'Remote catalogs',
      cli: 'CLI',
      recipes: 'Recipes',
    },
    titles: {
      guide: 'Get started with Etyma',
      angular: 'Use Etyma with Angular',
      analog: 'Use Etyma with AnalogJS',
      astro: 'Use Etyma with Astro',
      messages: 'Write messages with MessageFormat 2',
      'remote-catalogs': 'Load catalogs from a URL',
      cli: 'Check catalogs with the Etyma CLI',
      recipes: 'Recipes: a sitemap and the first visit',
    },
    playground: 'Playground',
    changelog: 'Changelog',
    search: {
      open: 'Search',
      label: 'Search the documentation',
      results: 'Results',
      none: 'Nothing found. Try another word.',
      failed: 'The search could not be loaded. Close it and try again.',
      close: 'Close',
    },
    astro: {
      lede: 'Astro keeps its own i18n routing. Etyma adds typed messages, localized paths and the SEO data your layout prints.',
    },
    messages: {
      lede: 'Plurals, selects, numbers and dates follow the rules of each language, and TypeScript knows which params every message needs.',
    },
    remote: {
      lede: 'Edit texts without a deploy, keep typed keys, and keep serving pages when the remote is slow or down.',
    },
    cli: {
      lede: 'etyma validate, contract and analyze find missing, stale and unused messages before they reach production.',
    },
    recipes: {
      eyebrow: 'Recipes',
      lede: 'A sitemap with every language, and a first visit in the language of the browser. Copy them and adapt them.',
    },
    example: {
      title: 'One message, every form',
      body: 'The same message with different params, formatted by @etyma/core in the language of this page. Change the language to see its own plural forms.',
    },
  },
  footer: {
    tagline: 'Typed internationalization for Angular, AnalogJS and Astro',
    product: 'Product',
    project: 'Project',
    languages: 'Languages',
    releases: 'Releases',
    license: 'MIT license',
    issues: 'Issues',
  },
  nav: {
    menu: 'Menu',
    start: 'Quick start',
    faq: 'FAQ',
    darkTheme: 'Switch to dark theme',
    lightTheme: 'Switch to light theme',
  },
  notFound: {
    title: 'Page not found',
    body: 'There is nothing at this address. It may have moved, or the link may be wrong.',
    home: 'Go to the home page',
  },
};

const es: SiteCopy = {
  seo: {
    description:
      'Etyma es un toolkit de i18n tipado para Angular, AnalogJS y Astro: MessageFormat 2, URLs localizadas, SSR traducido e hidratación sin parpadeos de idioma.',
  },
  hero: {
    releaseNotes: 'Notas de la versión',
    getStarted: 'Empezar',
    copy: 'Copiar',
    copied: 'Copiado',
    demoLabel: 'Vista previa en vivo',
    demoHint: 'MessageFormat 2 real, formateado por @etyma/core en esta página.',
    countLabel: 'Mensajes nuevos',
    matched: 'Variante elegida',
    source: 'inbox.mf2',
    rendered: 'Resultado',
    userName: 'Ada',
  },
  stack: { title: 'Pensado para el stack que ya usas' },
  compare: {
    eyebrow: 'La diferencia',
    title: 'Los errores de i18n se ven en el editor, no en producción.',
    body: 'La mayoría de capas i18n fallan en silencio en runtime. Etyma lleva cada uno de esos fallos a un sitio donde alguien lo ve antes.',
    before: 'Sin Etyma',
    after: 'Con Etyma',
    rows: [
      {
        before: 'Una errata en una clave llega a producción como una etiqueta vacía.',
        after:
          'Las claves desconocidas son errores de TypeScript, en código y en plantillas Angular.',
      },
      {
        before: 'La página muestra inglés mientras carga el idioma.',
        after: 'SSR transfiere el catálogo activo y la hidratación no lo vuelve a pedir.',
      },
      {
        before: 'Plurales construidos concatenando strings.',
        after: 'Plurales MessageFormat 2 que siguen las reglas de cada idioma.',
      },
      {
        before: 'Etiquetas hreflang escritas a mano que se desincronizan de las rutas.',
        after: 'lang, dir, canonical y hreflang siguen cada navegación.',
      },
      {
        before: 'Los usuarios descubren que faltan traducciones.',
        after: 'etyma validate rompe la CI antes de que el desajuste llegue a main.',
      },
    ],
  },
  features: {
    mf2Title: 'MessageFormat 2 integrado',
    mf2Body:
      'Plurales, selects, números, fechas y monedas con el estándar Unicode, no con una sintaxis inventada.',
    routesTitle: 'URLs localizadas',
    routesBody:
      '/docs, /es/docs, /uk/docs. La URL decide el idioma, así enlaces, buscadores y cachés coinciden.',
    remoteTitle: 'Catálogos locales o remotos',
    remoteBody:
      'Importa JSON, cárgalo de forma lazy o pídelo por HTTP. Un contrato generado mantiene tipados los catálogos remotos.',
    signalsTitle: 'Signals, sin Zone.js',
    signalsBody: 'locale(), direction() y ready() son signals. Sin Zone.js y sin suscripciones.',
  },
  types: {
    example: 'Errores de TypeScript en checkout.ts',
    body: 'Las claves, los nombres de los parámetros y sus tipos salen de tu catálogo. Una clave mal escrita, una variable que falta o una fecha donde va un número es un error de compilación, en el código y en las plantillas de Angular.',
  },
  start: {
    eyebrow: 'Inicio rápido',
    title: 'De la instalación al SSR traducido en tres pasos.',
    body: 'Elige tu framework. El core es el mismo en todos; solo cambia el adaptador.',
    install: 'Instalar',
    define: 'Definir',
    use: 'Usar',
    docs: 'Leer la guía completa',
  },
  packages: {
    npm: 'Ver en npm',
    descriptions: {
      core: 'Catálogos, MessageFormat 2, claves y parámetros tipados. Sin framework.',
      angular: 'injectI18n() basado en signals y t() en plantillas. Zoneless por diseño.',
      analog: 'Rutas de archivo localizadas, idioma cargado antes del SSR y head localizado.',
      astro: 'Páginas localizadas y mensajes renderizados en servidor para Astro 6 y 7.',
      tooling: 'Plugins de Vite que generan contratos y validan catálogos al compilar.',
      cli: 'etyma validate, contract y analyze, pensados para la CI.',
    },
  },
  faq: {
    eyebrow: 'FAQ',
    title: 'Lo que preguntan los equipos antes de cambiar.',
    items: [
      {
        question: '¿Etyma necesita SSR?',
        answer:
          'No. @etyma/angular funciona en cualquier aplicación Angular. Las rutas localizadas, el renderizado en servidor y el head SEO los aporta @etyma/analog cuando los quieras.',
      },
      {
        question: '¿Qué versiones están soportadas?',
        answer:
          'Angular 21 y 22, AnalogJS 2 y 3, y Astro 6 y 7. Cada combinación se comprueba en CI contra el paquete publicado.',
      },
      {
        question: '¿Pueden los traductores trabajar fuera del repositorio?',
        answer:
          'Sí. Los catálogos pueden servirse desde cualquier endpoint HTTP. Esta web carga los suyos desde un servicio remoto y aun así comprueba cada clave con un contrato generado.',
      },
      {
        question: '¿MessageFormat 2 está listo para producción?',
        answer:
          'Etyma usa la implementación de referencia de Unicode MessageFormat 2. Las funciones estables siempre están disponibles; las draft, como :date y :unit, están activadas por defecto y se pueden desactivar.',
      },
      {
        question: '¿Es open source?',
        answer:
          'Sí. Etyma tiene licencia MIT y se desarrolla en abierto en GitHub. Issues y pull requests son bienvenidos.',
      },
    ],
  },
  docs: {
    pages: 'Documentación',
    onThisPage: 'En esta página',
    englishOnly: 'La documentación técnica está en inglés.',
    nav: {
      guide: 'Primeros pasos',
      angular: 'Angular',
      analog: 'AnalogJS',
      astro: 'Astro',
      messages: 'Mensajes',
      'remote-catalogs': 'Catálogos remotos',
      cli: 'CLI',
      recipes: 'Recetas',
    },
    titles: {
      guide: 'Empieza con Etyma',
      angular: 'Usa Etyma con Angular',
      analog: 'Usa Etyma con AnalogJS',
      astro: 'Usa Etyma con Astro',
      messages: 'Escribe mensajes con MessageFormat 2',
      'remote-catalogs': 'Carga los catálogos desde una URL',
      cli: 'Comprueba los catálogos con la CLI de Etyma',
      recipes: 'Recetas: un sitemap y la primera visita',
    },
    playground: 'Playground',
    changelog: 'Registro de cambios',
    search: {
      open: 'Buscar',
      label: 'Buscar en la documentación (en inglés)',
      results: 'Resultados',
      none: 'No hay resultados. Prueba con otra palabra en inglés.',
      failed: 'No se pudo cargar el buscador. Ciérralo y vuelve a intentarlo.',
      close: 'Cerrar',
    },
    astro: {
      lede: 'Astro mantiene sus propias rutas por idioma. Etyma añade mensajes tipados, rutas localizadas y los datos SEO que imprime tu layout.',
    },
    messages: {
      lede: 'Los plurales, selectores, números y fechas siguen las reglas de cada idioma, y TypeScript sabe qué parámetros necesita cada mensaje.',
    },
    remote: {
      lede: 'Cambia textos sin desplegar, conserva las claves tipadas y sigue sirviendo páginas aunque el servidor remoto vaya lento o esté caído.',
    },
    cli: {
      lede: 'etyma validate, contract y analyze encuentran mensajes que faltan, sobran o ya no se usan antes de llegar a producción.',
    },
    recipes: {
      eyebrow: 'Recetas',
      lede: 'Un sitemap con todos los idiomas y una primera visita en el idioma del navegador. Cópialas y adáptalas.',
    },
    example: {
      title: 'Un mensaje, todas sus formas',
      body: 'El mismo mensaje con distintos parámetros, formateado por @etyma/core en el idioma de esta página. Cambia de idioma para ver sus propias formas del plural.',
    },
  },
  footer: {
    tagline: 'Internacionalización tipada para Angular, AnalogJS y Astro',
    product: 'Producto',
    project: 'Proyecto',
    languages: 'Idiomas',
    releases: 'Versiones',
    license: 'Licencia MIT',
    issues: 'Issues',
  },
  nav: {
    menu: 'Menú',
    start: 'Inicio rápido',
    faq: 'FAQ',
    darkTheme: 'Cambiar al tema oscuro',
    lightTheme: 'Cambiar al tema claro',
  },
  notFound: {
    title: 'Página no encontrada',
    body: 'No hay nada en esta dirección. Puede que haya cambiado o que el enlace esté mal.',
    home: 'Ir al inicio',
  },
};

const uk: SiteCopy = {
  seo: {
    description:
      'Etyma — типізований i18n-тулкіт для Angular, AnalogJS і Astro: MessageFormat 2, локалізовані URL, перекладений SSR і гідратація без мерехтіння мови.',
  },
  hero: {
    releaseNotes: 'Нотатки до випуску',
    getStarted: 'Почати',
    copy: 'Копіювати',
    copied: 'Скопійовано',
    demoLabel: 'Живий перегляд',
    demoHint: 'Справжній MessageFormat 2, відформатований @etyma/core на цій сторінці.',
    countLabel: 'Нові повідомлення',
    matched: 'Обраний варіант',
    source: 'inbox.mf2',
    rendered: 'Результат',
    userName: 'Ада',
  },
  stack: { title: 'Створено для стеку, який ви вже використовуєте' },
  compare: {
    eyebrow: 'Різниця',
    title: 'Помилкам i18n місце в редакторі, а не в продакшені.',
    body: 'Більшість i18n-рішень ламаються тихо, під час виконання. Etyma переносить кожну таку помилку туди, де її хтось побачить першим.',
    before: 'Без Etyma',
    after: 'З Etyma',
    rows: [
      {
        before: 'Друкарська помилка в ключі потрапляє в продакшен як порожній підпис.',
        after: 'Невідомі ключі — це помилки TypeScript, у коді та в шаблонах Angular.',
      },
      {
        before: 'Сторінка блимає англійською, поки вантажиться мова.',
        after: 'SSR передає активний каталог, тож гідратація не завантажує його вдруге.',
      },
      {
        before: 'Множина, склеєна конкатенацією рядків.',
        after: 'Множина MessageFormat 2 за правилами кожної мови.',
      },
      {
        before: 'Написані вручну hreflang розходяться з маршрутами.',
        after: 'lang, dir, canonical і hreflang оновлюються з кожною навігацією.',
      },
      {
        before: 'Про розбіжності в каталогах повідомляють користувачі.',
        after: 'etyma validate зупиняє CI, перш ніж розбіжність потрапить у main.',
      },
    ],
  },
  features: {
    mf2Title: 'Вбудований MessageFormat 2',
    mf2Body:
      'Множина, select, числа, дати й валюти за стандартом Unicode, а не за вигаданим синтаксисом.',
    routesTitle: 'Локалізовані URL',
    routesBody:
      '/docs, /es/docs, /uk/docs. Мову визначає URL, тож посилання, пошуковики й кеші узгоджені.',
    remoteTitle: 'Локальні або віддалені каталоги',
    remoteBody:
      'Імпортуйте JSON, вантажте його ліниво або отримуйте через HTTP. Згенерований контракт зберігає типи віддалених каталогів.',
    signalsTitle: 'Signals, без Zone.js',
    signalsBody: 'locale(), direction() і ready() — це signals. Без Zone.js і без підписок.',
  },
  types: {
    example: 'Помилки TypeScript у checkout.ts',
    body: 'Ключі, назви параметрів і їхні типи беруться з вашого каталогу. Неправильно написаний ключ, відсутня змінна чи дата там, де має бути число, — це помилка компіляції і в коді, і в шаблонах Angular.',
  },
  start: {
    eyebrow: 'Швидкий старт',
    title: 'Від встановлення до перекладеного SSR за три кроки.',
    body: 'Оберіть фреймворк. Ядро однакове скрізь, змінюється лише адаптер.',
    install: 'Встановити',
    define: 'Визначити',
    use: 'Використати',
    docs: 'Читати повний посібник',
  },
  packages: {
    npm: 'Відкрити в npm',
    descriptions: {
      core: 'Каталоги, MessageFormat 2, типізовані ключі й параметри. Без фреймворку.',
      angular: 'injectI18n() на signals і t() у шаблонах. Zoneless за задумом.',
      analog: 'Локалізовані файлові маршрути, мова до SSR і локалізований head.',
      astro: 'Локалізовані сторінки й серверні повідомлення для Astro 6 і 7.',
      tooling: 'Vite-плагіни, що генерують контракти й перевіряють каталоги під час збірки.',
      cli: 'etyma validate, contract і analyze для CI.',
    },
  },
  faq: {
    eyebrow: 'FAQ',
    title: 'Що питають команди перед переходом.',
    items: [
      {
        question: 'Чи потрібен Etyma SSR?',
        answer:
          'Ні. @etyma/angular працює в будь-якому Angular-застосунку. Локалізовані маршрути, серверний рендеринг і SEO-head додає @etyma/analog, коли вони потрібні.',
      },
      {
        question: 'Які версії підтримуються?',
        answer:
          'Angular 21 і 22, AnalogJS 2 і 3 та Astro 6 і 7. Кожну комбінацію перевіряє CI на опублікованих пакетах.',
      },
      {
        question: 'Чи можуть перекладачі працювати поза репозиторієм?',
        answer:
          'Так. Каталоги можна віддавати з будь-якого HTTP-ендпоінта. Цей сайт завантажує свої з віддаленого сервісу й однаково перевіряє кожен ключ через згенерований контракт.',
      },
      {
        question: 'Чи готовий MessageFormat 2 до продакшену?',
        answer:
          'Etyma використовує еталонну реалізацію Unicode MessageFormat 2. Стабільні функції доступні завжди; чернеткові, як-от :date і :unit, увімкнені за замовчуванням і їх можна вимкнути.',
      },
      {
        question: 'Це open source?',
        answer:
          'Так. Etyma має ліцензію MIT і розробляється відкрито на GitHub. Issues і pull requests вітаються.',
      },
    ],
  },
  docs: {
    pages: 'Документація',
    onThisPage: 'На цій сторінці',
    englishOnly: 'Технічна документація доступна англійською.',
    nav: {
      guide: 'Перші кроки',
      angular: 'Angular',
      analog: 'AnalogJS',
      astro: 'Astro',
      messages: 'Повідомлення',
      'remote-catalogs': 'Віддалені каталоги',
      cli: 'CLI',
      recipes: 'Рецепти',
    },
    titles: {
      guide: 'Початок роботи з Etyma',
      angular: 'Використовуйте Etyma з Angular',
      analog: 'Використовуйте Etyma з AnalogJS',
      astro: 'Використовуйте Etyma з Astro',
      messages: 'Пишіть повідомлення з MessageFormat 2',
      'remote-catalogs': 'Завантажуйте каталоги за URL-адресою',
      cli: 'Перевіряйте каталоги за допомогою Etyma CLI',
      recipes: 'Рецепти: sitemap і перший візит',
    },
    playground: 'Playground',
    changelog: 'Журнал змін',
    search: {
      open: 'Пошук',
      label: 'Пошук у документації (англійською)',
      results: 'Результати',
      none: 'Нічого не знайдено. Спробуйте інше слово англійською.',
      failed: 'Не вдалося завантажити пошук. Закрийте його та спробуйте ще раз.',
      close: 'Закрити',
    },
    astro: {
      lede: 'Astro зберігає власну маршрутизацію за мовами. Etyma додає типізовані повідомлення, локалізовані шляхи й SEO-дані для вашого layout.',
    },
    messages: {
      lede: 'Множина, вибір, числа й дати дотримуються правил кожної мови, а TypeScript знає, які параметри потрібні кожному повідомленню.',
    },
    remote: {
      lede: 'Змінюйте тексти без деплою, зберігайте типізовані ключі й віддавайте сторінки, навіть коли віддалений сервер повільний або недоступний.',
    },
    cli: {
      lede: 'etyma validate, contract і analyze знаходять відсутні, зайві й невикористані повідомлення до того, як вони потраплять у продакшен.',
    },
    recipes: {
      eyebrow: 'Рецепти',
      lede: 'Sitemap з усіма мовами та перший візит мовою браузера. Скопіюйте їх і адаптуйте.',
    },
    example: {
      title: 'Одне повідомлення, усі його форми',
      body: 'Те саме повідомлення з різними параметрами, відформатоване @etyma/core мовою цієї сторінки. Змініть мову, щоб побачити її власні форми множини.',
    },
  },
  footer: {
    tagline: 'Типізована інтернаціоналізація для Angular, AnalogJS і Astro',
    product: 'Продукт',
    project: 'Проєкт',
    languages: 'Мови',
    releases: 'Релізи',
    license: 'Ліцензія MIT',
    issues: 'Issues',
  },
  nav: {
    menu: 'Меню',
    start: 'Швидкий старт',
    faq: 'FAQ',
    darkTheme: 'Увімкнути темну тему',
    lightTheme: 'Увімкнути світлу тему',
  },
  notFound: {
    title: 'Сторінку не знайдено',
    body: 'За цією адресою нічого немає. Можливо, сторінку перенесено або посилання хибне.',
    home: 'На головну',
  },
};

export const SITE_COPY = { en, es, uk } as const satisfies Readonly<Record<string, SiteCopy>>;

export function siteCopy(locale: Locale): SiteCopy {
  const copies: Readonly<Record<string, SiteCopy | undefined>> = SITE_COPY;

  return copies[locale] ?? SITE_COPY.en;
}
