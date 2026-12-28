import { defineConfig, devices } from '@playwright/test'

import { CHECKOUT_NUMBER } from './scripts/lib/checkout.ts'

const PORT = 4200 + CHECKOUT_NUMBER
const baseURL = `http://localhost:${PORT}`

/** Runs against the production build, because only that build has the service worker. */
export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  forbidOnly: true,
  // Limits for what hangs, not for what is slow: on a busy computer everything takes much longer.
  timeout: 60_000,
  expect: { timeout: 20_000 },
  reporter: 'line',
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    {
      name: 'phone',
      use: { ...devices['Pixel 7'], viewport: { width: 384, height: 832 }, locale: 'bs-BA' },
    },
  ],
  webServer: {
    command: `pnpm exec vite preview --port ${PORT} --strictPort`,
    url: baseURL,
    reuseExistingServer: false,
  },
})
