import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/focusflow/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'FocusFlow — Attention Tracker',
        short_name: 'FocusFlow',
        description: 'Track your study sessions, measure focus, build streaks.',
        theme_color: '#7c6af7',
        background_color: '#0a0a0f',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/focusflow/',
        icons: [
          { src: '/focusflow/icon-192.svg', sizes: '192x192', type: 'image/svg+xml' },
          { src: '/focusflow/icon-512.svg', sizes: '512x512', type: 'image/svg+xml' },
          { src: '/focusflow/icon-512.svg', sizes: '512x512', type: 'image/svg+xml', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
      },
    }),
  ],
})
