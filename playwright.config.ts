import { defineConfig } from '@playwright/test';

const port = 3217;
const externalURL = process.env.SVMS_PLAYWRIGHT_BASE_URL;
const baseURL = externalURL || `http://127.0.0.1:${port}`;

export const localAdminURL = 'http://127.0.0.1:3218';
export const configuredAdminURL = 'http://127.0.0.1:3233';

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.{ts,mjs}',
  use: {
    baseURL,
    channel: process.env.PLAYWRIGHT_BROWSER_CHANNEL || undefined,
  },
  webServer: externalURL ? undefined : [{
    command: `node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port ${port}`,
    url: baseURL,
    env: { AI_CHAT_ENABLED: 'false' },
  }, {
    command: 'node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port 3218',
    url: localAdminURL,
    env: { AI_CHAT_ENABLED: 'false' },
  }, {
    command: 'node --import ./tests/fixtures/admin-upstreams.mjs node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3233',
    url: configuredAdminURL,
    env: { SVMS_RUN_ADMIN_HTTP_FIXTURE: '1', AI_CHAT_ENABLED: 'false' },
  }],
});
