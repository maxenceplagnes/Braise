import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // chemins relatifs : l'appli peut être hébergée dans un sous-dossier (GitHub Pages…)
  base: './',
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon-64.png', 'braise-apple-touch-icon.png', 'logo-mark.png'],
      manifest: {
        name: 'Epsilon — prépa',
        short_name: 'Epsilon',
        description: 'Tes exercices de prépa, un peu chaque jour, au bon moment.',
        lang: 'fr',
        start_url: './',
        scope: './',
        display: 'standalone',
        display_override: ['window-controls-overlay', 'standalone'],
        background_color: '#001133',
        theme_color: '#001133',
        id: './',
        categories: ['education', 'productivity'],
        related_applications: [{ platform: 'webapp', url: 'https://maxenceplagnes.github.io/Braise/manifest.webmanifest' }],
        shortcuts: [
          { name: 'Séance du jour', short_name: 'Séance', url: './#/session', icons: [{ src: 'braise-icon-192.png', sizes: '192x192' }] },
          { name: 'Réviser mes cartes', short_name: 'Cartes', url: './#/cards', icons: [{ src: 'braise-icon-192.png', sizes: '192x192' }] },
          { name: 'Colle de la semaine', short_name: 'Colle', url: './#/colles', icons: [{ src: 'braise-icon-192.png', sizes: '192x192' }] },
          { name: 'Planning de la semaine', short_name: 'Planning', url: './#/planning', icons: [{ src: 'braise-icon-192.png', sizes: '192x192' }] },
        ],
        icons: [
          { src: 'braise-icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'braise-icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'braise-icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,mjs,css,html,svg,png,woff2}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        // rappel quotidien (synchronisation périodique en arrière-plan)
        importScripts: ['sw-reminder.js'],
      },
    }),
  ],
  build: { target: 'es2020', chunkSizeWarningLimit: 2000 },
  worker: { format: 'es' },
});
