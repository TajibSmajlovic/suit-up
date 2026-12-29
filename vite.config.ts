import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { playwright } from '@vitest/browser-playwright'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

import { contentSecurityPolicy } from './tools/content-security-policy.ts'

export default defineConfig({
  resolve: { tsconfigPaths: true },
  // Browser errors reach the server log, so `pnpm agent:logs` shows both sides.
  server: { forwardConsole: true },
  // The security policy allows no `data:` address, and small files would become one.
  build: { assetsInlineLimit: 0 },
  plugins: [
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
    VitePWA({
      // An update waits until the app is closed, so it never replaces code under an open screen.
      registerType: 'prompt',
      includeAssets: ['icon.svg'],
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'] },
      manifest: {
        name: 'SuitUp',
        short_name: 'SuitUp',
        description: 'Your wardrobe, and what to wear today.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#dfe7ec',
        theme_color: '#dfe7ec',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
    contentSecurityPolicy(),
  ],
  test: {
    // Limits for what hangs, not for what is slow: on a busy computer everything takes much longer.
    testTimeout: 20_000,
    expect: { poll: { timeout: 10_000 } },
    projects: [
      {
        extends: true,
        test: {
          name: 'node',
          include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
          exclude: ['**/*.browser.test.*'],
        },
      },
      {
        extends: true,
        test: {
          name: 'browser',
          include: ['{src,tests}/**/*.browser.test.{ts,tsx}'],
          setupFiles: ['tests/screens/new-phone.ts'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({
              contextOptions: {
                // As on a phone that is not set to English, so text in the phone's language stands out.
                locale: 'bs-BA',
                // A click waits until its target stands still. Motion is tested in tests/e2e.
                reducedMotion: 'reduce',
              },
            }),
            viewport: { width: 384, height: 832 },
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
})
