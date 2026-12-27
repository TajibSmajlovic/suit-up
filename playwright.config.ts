import { defineConfig, devices } from '@playwright/test'

const PORT = 4183
const baseURL = `http://localhost:${PORT}`

/** Runs against the production build, because only that build has the service worker. */
export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  forbidOnly: true,
  reporter: 'line',
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    {
      name: 'phone',
      use: { ...devices['Pixel 7'], viewport: { width: 384, height: 832 } },
    },
  ],
  webServer: {
    command: `pnpm exec vite preview --port ${PORT} --strictPort`,
    url: baseURL,
    reuseExistingServer: false,
  },
})
