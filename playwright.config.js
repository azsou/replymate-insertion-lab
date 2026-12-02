import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  workers: 1,
  retries: 0,
  timeout: 30000,
  reporter: [['list'], ['json', { outputFile: 'results/playwright.json' }]],
  webServer: {
    command: 'node server.mjs',
    url: 'http://127.0.0.1:4173/plain-textarea.html',
    reuseExistingServer: false,
  },
});
