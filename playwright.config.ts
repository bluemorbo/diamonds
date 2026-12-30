import { defineConfig, devices } from '@playwright/test';

// Its own port, and no lock, so the tests can run while the game is being shared with "npm run preview".
const PORT = 4180;
const ADDRESS = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: true,
  timeout: 10_000,
  use: { baseURL: ADDRESS },
  webServer: {
    command: `npm run preview -- --port ${PORT} --strictPort --bypass-lock`,
    url: ADDRESS,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'iphone', use: { ...devices['iPhone 15'] } },
  ],
});
