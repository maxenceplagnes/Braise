import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

// Politique de sécurité du contenu, ajoutée seulement à la version publiée (le serveur de
// développement injecte ses propres scripts). Aucun script en ligne ni venu d'ailleurs, sauf
// ceux de la connexion Google : même si du texte piégé arrivait dans la page (chat, fiche…),
// le navigateur refuserait de l'exécuter.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval' https://apis.google.com https://www.gstatic.com https://www.google.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "media-src 'self' data: blob: https:",
  "connect-src 'self' data: blob: https: wss:",
  "worker-src 'self' blob:",
  "frame-src https://*.firebaseapp.com https://accounts.google.com https://apis.google.com https://www.google.com https://recaptcha.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');
const securityHeaders = {
  name: 'epsilon-csp',
  apply: 'build',
  transformIndexHtml: (html) => html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />\n    <meta name="referrer" content="strict-origin-when-cross-origin" />`),
};

export default defineConfig({
  // chemins relatifs : l'appli peut être hébergée dans un sous-dossier (GitHub Pages…)
  base: './',
  plugins: [
    preact(),
    securityHeaders,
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
