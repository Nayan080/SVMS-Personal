import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/browser',
  use: { baseURL: 'http://127.0.0.1:3110', browserName: 'chromium' },
  webServer: {
    command: `npm run ${process.env.PLAYWRIGHT_USE_BUILD === 'true' ? 'start' : 'dev'} -- --hostname 127.0.0.1 --port 3110`,
    url: 'http://127.0.0.1:3110',
    env: { AI_CHAT_ENABLED: 'false' },
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
