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
    /** The accent starts at the line break. */
    readonly title: string;
    readonly lede: string;
    readonly guide: string;
    readonly comparison: string;
    readonly releaseNotes: string;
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
  readonly types: {
    readonly title: string;
    readonly body: string;
    /** Names the example for a screen reader. */
    readonly example: string;
  };
  readonly urls: { readonly title: string; readonly body: string; readonly example: string };
  readonly cli: { readonly title: string; readonly body: string };
  readonly compatibility: {
    readonly title: string;
    readonly body: string;
    readonly install: string;
    readonly stability: string;
  };
  /** `code` and [linked words] are marked; `comparison.ts` has the addresses. */
  readonly comparison: {
    readonly title: string;
    readonly body: string;
    readonly rows: readonly { readonly feature: string; readonly cells: readonly string[] }[];
    readonly reasonsTitle: string;
    readonly reasons: readonly string[];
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
    readonly types: string;
    readonly urls: string;
    readonly cli: string;
    readonly compatibility: string;
    readonly comparison: string;
    readonly darkTheme: string;
    readonly lightTheme: string;
  };
  readonly notFound: { readonly title: string; readonly body: string; readonly home: string };
}

interface PageLede {
  readonly lede: string;
}

const en: SiteCopy = {
  seo: {
    description:
      'Etyma is a typed i18n toolkit for Angular, AnalogJS and Astro: MessageFormat 2, localized URLs, translated SSR and hydration without a flash of the wrong language.',
  },
  hero: {
    title: 'Typed i18n\nfor Angular, AnalogJS and Astro.',
    lede: 'A misspelled key does not compile. /es/docs is served in Spanish. A command finds the translations you are missing.',
    guide: 'Read the guide',
    comparison: 'See the comparison',
    releaseNotes: 'Release notes',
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
  types: {
    title: 'TypeScript reads your catalog.',
    body: 'Keys, parameter names and parameter types come from the source catalog, in code and in Angular templates. These are the errors TypeScript reports for this file.',
    example: 'TypeScript errors in checkout.ts',
  },
  urls: {
    title: 'One URL, one language.',
    body: 'This is what this site answers at /es/docs before any JavaScript runs. In Angular and AnalogJS the catalog travels with the page, so hydration does not request it again.',
    example: 'HTML this site answers at /es/docs',
  },
  cli: {
    title: 'The CLI finds the missing message.',
    body: 'This site leaves one message untranslated on purpose. Run the command: it reports that message and exits with code 1, which stops CI.',
  },
  compatibility: {
    title: 'Angular 21 and 22, AnalogJS 2 and 3, Astro 6 and 7.',
    body: 'CI installs the packed packages in clean applications with these versions and builds them.',
    install: 'Install',
    stability: 'What stays stable in 1.x',
  },
  comparison: {
    title: 'Etyma next to Transloco, ngx-translate and $localize.',
    body: 'Checked in December 2026 against each project’s documentation and published types.',
    rows: [
      {
        feature: 'Unknown key',
        cells: [
          'TypeScript error',
          'The key is `string` in [the published types]',
          'The key is `string` in [the published types]; a plugin adds type helpers',
          'No keys: [you mark the text] in the template',
        ],
      },
      {
        feature: 'Changing the language',
        cells: [
          'Without a reload',
          '[At runtime]',
          '[Without a reload]',
          '[Another copy of the app] per language, in its own folder',
        ],
      },
      {
        feature: 'One URL per language',
        cells: [
          'Included in AnalogJS; in Astro, Astro’s own',
          'Its [documentation index] has no page about it',
          'With [a plugin], Localize Router',
          '[Included], one folder per language',
        ],
      },
      {
        feature: 'Plurals',
        cells: [
          'MessageFormat 2',
          'ICU, with an official [plugin]',
          'ICU, with [a plugin]',
          '[ICU], included',
        ],
      },
      {
        feature: 'SSR',
        cells: [
          'Translated; the catalog travels with the page',
          '[Documented]; the page itself warns that it is out of date',
          '[A recipe] to avoid requesting the texts twice',
          'The text is already [in each build]',
        ],
      },
      {
        feature: 'Missing translations',
        cells: [
          '`etyma validate`',
          '[Keys Detective]',
          '[A plugin], ngx-translate-lint',
          '[A warning or an error] at build time',
        ],
      },
      { feature: 'Oldest Angular', cells: ['21', '16', '18', 'Your project’s'] },
    ],
    reasonsTitle: 'When not to choose Etyma',
    reasons: [
      'Your app is on Angular 20 or earlier.',
      'Your translators work with XLIFF files: [$localize reads and writes them].',
      'You want no translation code in the browser: $localize puts the text in each build.',
      'You use React, Vue or Svelte: there is no adapter.',
      'You already use Transloco or ngx-translate and typed keys or localized URLs are not a problem for you.',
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
    types: 'Types',
    urls: 'URLs',
    cli: 'CLI',
    compatibility: 'Compatibility',
    comparison: 'Comparison',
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
    title: 'i18n tipado\npara Angular, AnalogJS y Astro.',
    lede: 'Una clave mal escrita no compila. /es/docs se sirve en español. Un comando encuentra las traducciones que faltan.',
    guide: 'Leer la guía',
    comparison: 'Ver la comparación',
    releaseNotes: 'Notas de la versión',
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
  types: {
    title: 'TypeScript lee tu catálogo.',
    body: 'Las claves, los nombres de los parámetros y sus tipos salen del catálogo de origen, en código y en plantillas de Angular. Estos son los errores que da TypeScript con este archivo.',
    example: 'Errores de TypeScript en checkout.ts',
  },
  urls: {
    title: 'Una URL, un idioma.',
    body: 'Esto responde esta web en /es/docs antes de ejecutar JavaScript. En Angular y AnalogJS el catálogo viaja con la página, así que la hidratación no lo vuelve a pedir.',
    example: 'HTML que responde esta web en /es/docs',
  },
  cli: {
    title: 'La CLI encuentra el mensaje que falta.',
    body: 'Esta web deja un mensaje sin traducir a propósito. Ejecuta el comando: avisa de ese mensaje y sale con código 1, que detiene la CI.',
  },
  compatibility: {
    title: 'Angular 21 y 22, AnalogJS 2 y 3, Astro 6 y 7.',
    body: 'La CI instala los paquetes ya empaquetados en aplicaciones limpias con estas versiones y las compila.',
    install: 'Instalar',
    stability: 'Qué se mantiene estable en 1.x',
  },
  comparison: {
    title: 'Etyma junto a Transloco, ngx-translate y $localize.',
    body: 'Comprobado en diciembre de 2026 con la documentación y los tipos publicados de cada proyecto.',
    rows: [
      {
        feature: 'Clave desconocida',
        cells: [
          'Error de TypeScript',
          'La clave es `string` en [los tipos publicados]',
          'La clave es `string` en [los tipos publicados]; hay un plugin con utilidades de tipos',
          'No usa claves: [marcas el texto] en la plantilla',
        ],
      },
      {
        feature: 'Cambiar de idioma',
        cells: [
          'Sin recargar',
          '[En ejecución]',
          '[Sin recargar]',
          '[Otra copia de la app] por idioma, en su carpeta',
        ],
      },
      {
        feature: 'URL por idioma',
        cells: [
          'Incluida en AnalogJS; en Astro, la de Astro',
          'Su [índice de documentación] no tiene página sobre ello',
          'Con [un plugin], Localize Router',
          '[Incluida], una carpeta por idioma',
        ],
      },
      {
        feature: 'Plurales',
        cells: [
          'MessageFormat 2',
          'ICU, con [un plugin] oficial',
          'ICU, con [un plugin]',
          '[ICU], incluido',
        ],
      },
      {
        feature: 'SSR',
        cells: [
          'Traducido; el catálogo viaja con la página',
          '[Documentado]; la propia página avisa de que está desactualizada',
          '[Receta] para no pedir los textos dos veces',
          'El texto ya va [en cada compilación]',
        ],
      },
      {
        feature: 'Textos que faltan',
        cells: [
          '`etyma validate`',
          '[Keys Detective]',
          '[Un plugin], ngx-translate-lint',
          '[Aviso o error] al compilar',
        ],
      },
      { feature: 'Angular mínimo', cells: ['21', '16', '18', 'El de tu proyecto'] },
    ],
    reasonsTitle: 'Cuándo no elegir Etyma',
    reasons: [
      'Tu aplicación usa Angular 20 o anterior.',
      'Tus traductores trabajan con archivos XLIFF: [$localize los lee y los genera].',
      'No quieres código de traducción en el navegador: $localize deja el texto escrito en cada compilación.',
      'Usas React, Vue o Svelte: no hay adaptador.',
      'Ya usas Transloco o ngx-translate y no echas en falta claves tipadas ni URLs por idioma.',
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
    types: 'Tipos',
    urls: 'URLs',
    cli: 'CLI',
    compatibility: 'Compatibilidad',
    comparison: 'Comparación',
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
    title: 'Типізований i18n\nдля Angular, AnalogJS та Astro.',
    lede: 'Ключ із помилкою не компілюється. /es/docs віддається іспанською. Одна команда знаходить переклади, яких бракує.',
    guide: 'Читати посібник',
    comparison: 'Переглянути порівняння',
    releaseNotes: 'Нотатки до випуску',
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
  types: {
    title: 'TypeScript читає ваш каталог.',
    body: 'Ключі, назви параметрів та їхні типи беруться з вихідного каталогу, у коді та в шаблонах Angular. Це помилки, які TypeScript показує для цього файлу.',
    example: 'Помилки TypeScript у checkout.ts',
  },
  urls: {
    title: 'Одна URL-адреса, одна мова.',
    body: 'Так цей сайт відповідає на /es/docs ще до виконання JavaScript. В Angular та AnalogJS каталог передається разом зі сторінкою, тому гідратація не запитує його знову.',
    example: 'HTML, яким цей сайт відповідає на /es/docs',
  },
  cli: {
    title: 'CLI знаходить повідомлення, якого бракує.',
    body: 'Цей сайт навмисно залишає одне повідомлення без перекладу. Запустіть команду: вона повідомить про нього й завершиться з кодом 1, що зупиняє CI.',
  },
  compatibility: {
    title: 'Angular 21 і 22, AnalogJS 2 і 3, Astro 6 і 7.',
    body: 'CI встановлює зібрані пакети в чисті застосунки з цими версіями та збирає їх.',
    install: 'Встановити',
    stability: 'Що залишається стабільним у 1.x',
  },
  comparison: {
    title: 'Etyma поруч із Transloco, ngx-translate і $localize.',
    body: 'Перевірено в грудні 2026 року за документацією та опублікованими типами кожного проєкту.',
    rows: [
      {
        feature: 'Невідомий ключ',
        cells: [
          'Помилка TypeScript',
          'Ключ має тип `string` в [опублікованих типах]',
          'Ключ має тип `string` в [опублікованих типах]; є плагін з утилітами типів',
          'Без ключів: [ви позначаєте текст] у шаблоні',
        ],
      },
      {
        feature: 'Зміна мови',
        cells: [
          'Без перезавантаження',
          '[Під час виконання]',
          '[Без перезавантаження]',
          '[Окрема копія застосунку] для кожної мови, у своїй теці',
        ],
      },
      {
        feature: 'URL для кожної мови',
        cells: [
          'Вбудовано в AnalogJS; в Astro — засобами Astro',
          'У його [змісті документації] немає сторінки про це',
          'Через [плагін] Localize Router',
          '[Вбудовано], окрема тека для кожної мови',
        ],
      },
      {
        feature: 'Множина',
        cells: [
          'MessageFormat 2',
          'ICU, через офіційний [плагін]',
          'ICU, через [плагін]',
          '[ICU], вбудовано',
        ],
      },
      {
        feature: 'SSR',
        cells: [
          'Перекладено; каталог передається зі сторінкою',
          '[Описано]; сама сторінка попереджає, що застаріла',
          '[Рецепт], щоб не запитувати тексти двічі',
          'Текст уже є [в кожній збірці]',
        ],
      },
      {
        feature: 'Відсутні переклади',
        cells: [
          '`etyma validate`',
          '[Keys Detective]',
          '[Плагін] ngx-translate-lint',
          '[Попередження або помилка] під час збірки',
        ],
      },
      { feature: 'Найстаріший Angular', cells: ['21', '16', '18', 'Той, що у вашому проєкті'] },
    ],
    reasonsTitle: 'Коли не варто обирати Etyma',
    reasons: [
      'Ваш застосунок працює на Angular 20 або старішій версії.',
      'Ваші перекладачі працюють із файлами XLIFF: [$localize їх читає та створює].',
      'Ви не хочете коду перекладу в браузері: $localize вбудовує текст у кожну збірку.',
      'Ви використовуєте React, Vue або Svelte: адаптера немає.',
      'Ви вже користуєтеся Transloco або ngx-translate, і вам не бракує типізованих ключів чи локалізованих URL-адрес.',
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
    types: 'Типи',
    urls: 'URL-адреси',
    cli: 'CLI',
    compatibility: 'Сумісність',
    comparison: 'Порівняння',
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
