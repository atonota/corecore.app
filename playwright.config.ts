import { defineConfig, devices } from '@playwright/test';

// Runs against the production build (astro build, then astro preview).
// PW_PORT: use another port when 4341 is taken. SITE_BASE must match the build.
const PORT = process.env.PW_PORT ? Number(process.env.PW_PORT) : 4341;
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) throw new Error(`Invalid PW_PORT: ${process.env.PW_PORT}`);
const rawBase = (process.env.SITE_BASE || '/corecore.app/').replace(/^\/+|\/+$/g, '');
const BASE_PATH = rawBase ? `/${rawBase}/` : '/';
export const BASE_URL = `http://127.0.0.1:${PORT}${BASE_PATH}`;

// Firefox is not part of the default matrix (owner decision); Chromium and WebKit only.
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  // One local worker: several site agents share this machine.
  workers: process.env.CI ? 2 : 1,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    // --ignore-lock: the test server runs in the foreground, independent of any background preview.
    command: `npm run preview -- --ignore-lock --host 127.0.0.1 --port ${PORT}`,
    url: BASE_URL,
    reuseExistingServer: false,
    timeout: 60_000,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, grepInvert: /@touch/ },
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, grepInvert: /@touch/ },
    // Touch profile (emulation): only scenarios tagged @touch.
    { name: 'iphone-13', use: { ...devices['iPhone 13'] }, grep: /@touch/ },
  ],
});
