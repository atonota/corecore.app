import { defineConfig, devices } from '@playwright/test';

// Runs against the production build (npm run build), served the way GitHub Pages serves it
// (scripts/serve.mjs: /de/produkte -> de/produkte.html, unknown paths -> 404.html with status 404).
// PW_PORT: use another port when 4341 is taken; the pseudo-localised build is served on PW_PORT + 1.
const PORT = process.env.PW_PORT ? Number(process.env.PW_PORT) : 4341;
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65534) throw new Error(`Invalid PW_PORT: ${process.env.PW_PORT}`);
const rawBase = (process.env.SITE_BASE || '/corecore.app/').replace(/^\/+|\/+$/g, '');
const BASE_PATH = rawBase ? `/${rawBase}/` : '/';
export const BASE_URL = `http://127.0.0.1:${PORT}${BASE_PATH}`;
export const PSEUDO_URL = `http://127.0.0.1:${PORT + 1}${BASE_PATH}`;

// Firefox is not part of the matrix (owner decision); Chromium and WebKit only.
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  // One local worker: several site agents share this machine.
  workers: process.env.CI ? 2 : 1,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  timeout: 120_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: [
    { command: `node scripts/serve.mjs --dir dist --port ${PORT}`, url: BASE_URL, reuseExistingServer: false, timeout: 30_000 },
    { command: `node scripts/serve.mjs --dir dist-pseudo --port ${PORT + 1}`, url: PSEUDO_URL, reuseExistingServer: false, timeout: 30_000 },
  ],
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, grepInvert: /@touch|@pseudo/ },
    { name: 'webkit', use: { ...devices['Desktop Safari'] }, grepInvert: /@touch|@pseudo/ },
    // Touch profile (emulation): only scenarios tagged @touch.
    { name: 'iphone-13', use: { ...devices['iPhone 13'] }, grep: /@touch/ },
    // Pseudo-localised build: every message 40 percent longer with accented letters.
    { name: 'pseudo', use: { ...devices['Desktop Chrome'], baseURL: PSEUDO_URL }, grep: /@pseudo/ },
  ],
});
