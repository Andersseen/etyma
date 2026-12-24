import analog from '@analogjs/platform';
import angular from '@analogjs/vite-plugin-angular';
import nitro from '@analogjs/vite-plugin-nitro';
import { defineConfig } from 'vite';

// The three plugins, listed as `create-analog` 3 writes them.
export default defineConfig({
  build: { target: ['es2022'] },
  resolve: { mainFields: ['module'] },
  plugins: [
    analog({ content: { highlighter: 'prism' }, prerender: { routes: [] } }),
    angular(),
    nitro(),
  ],
});
