import { defineConfig, devices } from '@playwright/test';

// Runs against the production build (npm run build), served the way GitHub Pages serves it
// (scripts/serve.mjs: /de/produkte -> de/produkte.html, unknown paths -> 404.html with status 404).
// PW_PORT: use another port when 4341 is taken; the pseudo-localised build is served on PW_PORT + 1.
const PORT = process.env.PW_PORT ? Number(process.env.PW_PORT) : 4341;
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65534) throw new Error(`Invalid PW_PORT: ${process.env.PW_PORT}`);
const rawBase = (process.env.SITE_BASE || '/').replace(/^\/+|\/+$/g, '');
const BASE_PATH = rawBase ? `/${rawBase}/` : '/';
export const BASE_URL = `http://127.0.0.1:${PORT}${BASE_PATH}`;
export const PSEUDO_URL = `http://127.0.0.1:${PORT + 1}${BASE_PATH}`;

// Round 4: the consent banner covers 30 to 45 percent of the viewport on a first visit. Every test starts
// with a stored choice (all rejected) so the banner stays closed; tests/consent.spec.ts starts without it.
// Version 2 since Google Tag Manager arrived (26 December 2026); version 1 choices are asked again.
const decided = JSON.stringify({ v: 2, analytics: false, marketing: false, date: new Date().toISOString() });
// The language window works the same way: 'closed' means the visitor already answered it. Tests that start
// without a consent choice use LANGUAGE_ANSWERED_STATE; tests/language.spec.ts starts with empty storage.
const LANGUAGE_ANSWERED = { name: 'site-language', value: 'closed' };
const stateWith = (localStorage: { name: string; value: string }[]) => ({
  cookies: [],
  origins: [PORT, PORT + 1].map((p) => ({ origin: `http://127.0.0.1:${p}`, localStorage })),
});
export const CONSENT_STATE = stateWith([{ name: 'site-consent', value: decided }, LANGUAGE_ANSWERED]);
export const LANGUAGE_ANSWERED_STATE = stateWith([LANGUAGE_ANSWERED]);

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
    storageState: CONSENT_STATE,
    // Round 4 batch 3: parallax and reveal follow the scroll position. Layout, contrast and overlap checks
    // read the settled page, so every test runs with reduced motion; tests/motion.spec.ts switches it back on.
    reducedMotion: 'reduce',
    screenshot: 'only-on-failure',
  },
  webServer: [
    { command: `node scripts/serve.mjs --dir ${process.env.OUT_DIR || 'dist'} --port ${PORT}`, url: BASE_URL, reuseExistingServer: false, timeout: 30_000 },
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
