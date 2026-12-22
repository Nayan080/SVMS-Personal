import { defineConfig } from '@playwright/test';

const port = 3217;
const baseURL = `http://127.0.0.1:${port}`;

export const localAdminURL = 'http://127.0.0.1:3218';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.{ts,mjs}',
  use: {
    baseURL,
    channel: process.env.PLAYWRIGHT_BROWSER_CHANNEL || undefined,
  },
  webServer: [{
    command: `node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port ${port}`,
    url: baseURL,
    env: { AI_CHAT_ENABLED: 'false' },
  }, {
    command: 'node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port 3218',
    url: localAdminURL,
    env: { AI_CHAT_ENABLED: 'false' },
  }],
});
