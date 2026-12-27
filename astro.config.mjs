import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import joinJaLines from './src/lib/joinJaLines.mjs';
import phraseBreaks from './src/lib/phrases.mjs';

const SITE = process.env.SITE_URL ?? 'https://example.github.io';
const BASE = process.env.BASE_PATH ?? '/slate-errors';

export default defineConfig({
  site: SITE,
  base: BASE,
  trailingSlash: 'always',
  output: 'static',
  // Astro 7 の既定（jsx）は行をまたぐ要素の間の空白を消すので、以前の挙動に固定する
  compressHTML: true,
  build: {
    format: 'directory',
    assets: '_assets',
  },
  markdown: { processor: unified({ remarkPlugins: [joinJaLines], rehypePlugins: [phraseBreaks] }) },
  integrations: [mdx(), sitemap()],
  vite: {
    // 親のフォルダにある別の版の cookie を拾って、組み立てが止まらないようにする
    environments: { prerender: { resolve: { noExternal: ['cookie'] } } },
    plugins: [tailwindcss()],
    resolve: {
      alias: { '@': new URL('./src', import.meta.url).pathname },
    },
  },
});
