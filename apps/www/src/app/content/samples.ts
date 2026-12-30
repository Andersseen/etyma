interface Sample {
  readonly language: 'html';
  readonly code: string;
}

/**
 * The code shown on the home page. The build colours it; see `vite/site.ts`.
 *
 * `response` is what this site answers at `/es/docs`, one tag per line. `…` stands for the
 * attributes left out. `e2e/landing.spec.ts` looks for every line in the real answer.
 */
export const SAMPLES = {
  response: {
    language: 'html',
    code: `<html lang="es" …>
<title>Empieza con Etyma | Etyma</title>
<link rel="canonical" href="https://etyma.andersseen.dev/es/docs" …>
<link rel="alternate" … hreflang="en" href="https://etyma.andersseen.dev/docs">
<link rel="alternate" … hreflang="es" href="https://etyma.andersseen.dev/es/docs">
<link rel="alternate" … hreflang="uk" href="https://etyma.andersseen.dev/uk/docs">
<h1 …>Empieza con Etyma</h1>`,
  },
} as const satisfies Readonly<Record<string, Sample>>;

export type SampleName = keyof typeof SAMPLES;
