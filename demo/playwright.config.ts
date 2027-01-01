import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  outputDir: '../test-results',
  retries: 1,
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
