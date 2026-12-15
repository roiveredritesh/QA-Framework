import { defineConfig, devices, type Project } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { proxyFromEnv } from './tests/support/proxy.ts';

// Load .env without a dependency. Values already in the environment win.
if (existsSync('.env')) {
  for (const line of readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}

const BASE_URL = process.env.BASE_URL || 'https://practicesoftwaretesting.com';
const API_URL = process.env.API_URL || 'https://api.practicesoftwaretesting.com';
const browsers = (process.env.BROWSERS || 'chromium').split(',').map((b) => b.trim()).filter(Boolean);

const deviceFor: Record<string, string> = { chromium: 'Desktop Chrome', firefox: 'Desktop Firefox', webkit: 'Desktop Safari' };

const uiProjects: Project[] = browsers
  .filter((b) => deviceFor[b])
  .map((b) => ({
    name: b,
    testDir: './tests/specs/ui',
    use: { ...devices[deviceFor[b]], baseURL: BASE_URL },
  }));

export default defineConfig({
  testDir: './tests/specs',
  globalSetup: './tests/support/global-setup.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    trace: 'retain-on-failure',
    testIdAttribute: process.env.TEST_ID_ATTRIBUTE || 'data-test',
    screenshot: 'only-on-failure',
    video: 'off',
    proxy: proxyFromEnv(),
  },
  // Optional app to start before the tests (used by the eval suite's local shop, or a local dev server).
  webServer: process.env.QA_WEB_SERVER
    ? { command: process.env.QA_WEB_SERVER, url: BASE_URL, reuseExistingServer: true, timeout: 30_000 }
    : undefined,
  projects: [
    ...uiProjects,
    {
      name: 'api',
      testDir: './tests/specs/api',
      use: { baseURL: API_URL, extraHTTPHeaders: { Accept: 'application/json' } },
    },
  ],
});
