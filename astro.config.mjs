import { defineConfig } from 'astro/config';
import Icons from 'unplugin-icons/vite';

export default defineConfig({
  site: 'https://www.symmetricalcode.com',
  trailingSlash: 'never',
  server: { port: 5173 },
  devToolbar: { enabled: false },
  vite: {
    plugins: [Icons({ compiler: 'astro' })],
    // Nothing is inlined into the HTML as a script: the CSP (vercel.json) only allows files.
    build: {
      assetsInlineLimit: 0,
      // Astro's default (esnext) lets the minifier fold `animation-timeline` into `animation`,
      // which no browser accepts, so the scroll-driven animations stop working.
      cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4'],
    },
  },
});
