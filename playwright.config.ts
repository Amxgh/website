  import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests run against a production build that includes the generated photo
 * fixtures (`.fixture-dist/`, never deployed).
 *
 * By default the installed Google Chrome is used, so no browser download is needed.
 * Set PW_CHANNEL=chromium (after `npx playwright install chromium`) to use Playwright's own.
 */
const PORT = 4323;
const channel = process.env.PW_CHANNEL ?? 'chrome';

export default defineConfig({
  testDir: 'tests',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    channel: channel === 'chromium' ? undefined : channel,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } }, grepInvert: /@mobile/ },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, grep: /@mobile/ },
  ],
  webServer: {
    command: `node scripts/fixture-site.mjs both --port ${PORT}`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
