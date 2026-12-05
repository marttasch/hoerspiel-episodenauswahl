/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * GitHub Pages serves 404.html for unknown paths. A copy of index.html lets
 * deep links like /ddf/folge/47 boot the SPA, which then routes client-side.
 */
function spaFallback404(): Plugin {
  return {
    name: 'spa-fallback-404',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const index = bundle['index.html'];
      if (index?.type !== 'asset') {
        this.error('index.html not found in bundle');
      }
      this.emitFile({ type: 'asset', fileName: '404.html', source: index.source });
    },
  };
}

const isTest = process.env.VITEST === 'true';

export default defineConfig({
  base: '/',
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    spaFallback404(),
    !isTest &&
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: false,
        includeAssets: [],
        manifest: {
          name: 'Hörspiel-Episodenauswahl',
          short_name: 'Episodenauswahl',
          description: 'Zufällige Folgen und Suche für Hörspielserien',
          lang: 'de',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          theme_color: '#0E0F14',
          background_color: '#0E0F14',
          icons: [
            { src: '/icons/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: '/icons/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: '/icons/maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          // App shell only. Covers (public/series/*/covers, ~18 MB) are never
          // precached; runtime caching for them is planned for phase 5.
          globPatterns: [
            'index.html',
            'assets/*.{js,css}',
            // Font subsets needed for German text; other subsets load on demand.
            'assets/*-latin-*.woff2',
            'favicon.svg',
            'apple-touch-icon.png',
            'textures/*.png',
            'series/*/episodes.json',
            'series/*/logo-*.png',
          ],
          globIgnores: ['404.html', 'series/*/covers/**'],
          navigateFallback: 'index.html',
          // A new worker takes over at once, also from pages that never ask it
          // to (e.g. the legacy app's worker); old precaches are removed.
          skipWaiting: true,
          clientsClaim: true,
          cleanupOutdatedCaches: true,
        },
      }),
  ],
  server: {
    port: 3000,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    restoreMocks: true,
  },
});
