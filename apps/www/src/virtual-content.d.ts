/* eslint-disable @typescript-eslint/consistent-type-imports -- a file with an import at the top
   stops being a place where ambient modules can be declared. */

declare module 'virtual:etyma-docs/*' {
  const content: import('../vite/docs-content').DocContent;
  export default content;
}

declare module 'virtual:etyma-facts' {
  const facts: {
    /** The version of `@etyma/core`, `@etyma/angular` and `@etyma/analog`, released together. */
    readonly version: string;
  };
  export default facts;
}

declare module 'virtual:etyma-search' {
  const sections: readonly import('./app/content/docs-search').DocSection[];
  export default sections;
}

declare module 'virtual:etyma-samples' {
  const samples: Readonly<
    Record<
      import('./app/content/samples').SampleName,
      { readonly code: string; readonly html: string }
    >
  >;
  export default samples;
}
