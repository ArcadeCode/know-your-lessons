import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon-192.png', 'icons/icon-512.png'],
      manifest: {
        name: 'Know You Lessons',
        short_name: 'KYL',
        description: 'Rédige des flashcards et entraîne-toi à répondre, comme à un DS.',
        start_url: '/',
        display: 'standalone',
        background_color: '#e7e2d5',
        theme_color: '#16233b',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,ico,webmanifest}'],
        // App-shell offline-first : tout le fonctionnement (lecture/écriture de decks)
        // repose sur IndexedDB en local, aucune requête réseau n'est nécessaire à l'usage.
        navigateFallback: 'index.html'
      }
    })
  ]
})
