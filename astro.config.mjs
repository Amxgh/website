// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { shikiTheme } from './src/styles/shiki-theme.mjs';
import { rehypeEnhance } from './src/lib/rehype-enhance.mjs';

/*
 * Development fixtures (generated placeholder photographs) are only ever loaded when
 * SITE_FIXTURES=1. `astro dev` turns them on by default so the gallery can be explored
 * before real photographs exist; production builds never include them.
 * See docs/CONTENT.md → "Fixtures".
 */
const isDev = process.argv.includes('dev');
if (process.env.SITE_FIXTURES === undefined) process.env.SITE_FIXTURES = isDev ? '1' : '0';
const fixtureBuild = process.env.SITE_FIXTURES === '1' && !isDev;

export default defineConfig({
  // The production domain, from the repository's original CNAME file.
  site: 'https://amxgh.com',
  trailingSlash: 'ignore',
  // Fixture builds are for local testing only and are written to a separate directory
  // so they can never be mistaken for the deployable `dist/`.
  outDir: fixtureBuild ? './.fixture-dist' : './dist',

  build: {
    // The whole stylesheet is small; inlining it removes a render-blocking request.
    inlineStylesheets: 'always',
  },

  // Prepare the next room when a link to it is pointed at or focused. Where the browser can
  // (Chromium's speculation rules) the room is prerendered: loaded, laid out and drawn out of
  // sight, so moving to it skips its whole load and only the page transition is left.
  // Elsewhere its HTML is fetched. scripts/swipe.ts prepares the rooms a swipe away too.
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  experimental: { clientPrerender: true },

  fonts: [
    {
      // Display: Newsreader pinned at its display optical size (see src/assets/fonts/).
      provider: fontProviders.local(),
      name: 'Newsreader',
      cssVariable: '--font-display',
      fallbacks: ['Georgia', 'serif'],
      options: {
        variants: [
          { src: ['./src/assets/fonts/newsreader-display-normal.woff2'], weight: '200 500', style: 'normal' },
          { src: ['./src/assets/fonts/newsreader-display-italic.woff2'], weight: '200 500', style: 'italic' },
        ],
      },
    },
    {
      // Text and interface.
      provider: fontProviders.local(),
      name: 'Hanken Grotesk',
      cssVariable: '--font-sans',
      fallbacks: ['system-ui', 'sans-serif'],
      options: {
        variants: [
          {
            src: ['@fontsource-variable/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2'],
            weight: '100 900',
            style: 'normal',
          },
        ],
      },
    },
    {
      // Anything measured: dates, counts, coordinates, exposure.
      provider: fontProviders.local(),
      name: 'IBM Plex Mono',
      cssVariable: '--font-mono',
      fallbacks: ['ui-monospace', 'monospace'],
      options: {
        variants: [
          { src: ['@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2'], weight: 400, style: 'normal' },
        ],
      },
    },
  ],

  markdown: {
    // The remark/rehype pipeline, for maths and the build-time enhancements below.
    processor: unified({
      remarkPlugins: [remarkMath],
      // MathML output renders natively in current browsers: no KaTeX CSS or fonts shipped.
      rehypePlugins: [[rehypeKatex, { output: 'mathml' }], rehypeEnhance],
    }),
    shikiConfig: { theme: shikiTheme, wrap: false },
  },

  integrations: [
    sitemap({
      filter: (page) => !/\/404\/?$/.test(page),
    }),
  ],

  devToolbar: { enabled: false },
});
