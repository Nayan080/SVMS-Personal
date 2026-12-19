import { defineConfig } from '@playwright/test';

const port = 3217;
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.{ts,mjs}',
  use: {
    baseURL,
    channel: process.env.PLAYWRIGHT_BROWSER_CHANNEL || undefined,
  },
  webServer: {
    command: `corepack pnpm start --hostname 127.0.0.1 --port ${port}`,
    url: baseURL,
    env: { AI_CHAT_ENABLED: 'false' },
  },
});
