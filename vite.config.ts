/// <reference types="vitest" />
import { defineConfig, configDefaults } from 'vitest/config'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    react(), 
    tailwindcss(), 
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'masked-icon.svg'],
      workbox: {
        // Precache the 2D app shell only. The Three.js vendor chunk, the 3D
        // models (.glb) and audio are intentionally left out so a 2D-only
        // visitor never downloads them; they are cached at runtime on first use.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest}'],
        globIgnores: ['**/vendor-three-*.js'],
        runtimeCaching: [
          {
            // Three.js bundle: fetched only when the 3D view is loaded.
            urlPattern: /\/assets\/vendor-three-.*\.js$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'three-bundle',
              expiration: { maxEntries: 4, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: ({ url }) => url.pathname.endsWith('.glb'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'model-cache',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
              rangeRequests: true,
            },
          },
          {
            urlPattern: ({ url }) => /\.(?:mp3|wav)$/.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'audio-cache',
              expiration: { maxEntries: 40, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
              rangeRequests: true,
            },
          },
        ],
      },
      manifest: {
        name: 'Pac-Man Lab',
        short_name: 'PacManLab',
        description: '3D Pac-Man Game',
        theme_color: '#000000',
        background_color: '#000000',
        display: 'standalone',
        orientation: 'any',
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      }
    })
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          // Keep Vite's shared preload helper with the always-loaded React chunk
          // (not vendor-three) so the 2D entry never pulls the Three.js bundle
          // just to load lazy routes.
          if (id.includes('preload-helper')) return 'vendor-react';
          if (!id.includes('node_modules')) return;
          if (id.includes('node_modules/@react-three/') || id.includes('node_modules/three/')) return 'vendor-three';
          // react-i18next must stay with react (it calls React.createContext at
          // module init); only the framework-agnostic i18next cores go separately.
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/react-router') ||
            id.includes('node_modules/react-i18next/') ||
            id.includes('node_modules/scheduler/')
          ) return 'vendor-react';
          if (id.includes('node_modules/i18next')) return 'vendor-i18n';
        },
      }
    }
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/tests/setup.ts',
    css: false,
    // Exclude local tooling worktrees from test discovery.
    exclude: [...configDefaults.exclude, '**/.claude/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'text', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/main.tsx',
        'src/vite-env.d.ts',
        'src/**/*.d.ts',
        'src/tests/**',
      ],
    },
  }
})