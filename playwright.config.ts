import { defineConfig } from '@playwright/test';

const port = 8099;

// Serves an existing export (`npm run test:e2e` builds it first). Set BASE_URL to test a deployment.
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 25_000,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: process.env.BASE_URL || `http://127.0.0.1:${port}`,
    browserName: 'chromium',
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    trace: 'retain-on-failure',
  },
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'node tests/e2e/serve.mjs',
        url: `http://127.0.0.1:${port}`,
        env: { E2E_PORT: String(port) },
        reuseExistingServer: false,
      },
});
