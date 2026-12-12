const { defineConfig } = require('@playwright/test');
module.exports = defineConfig({
  testDir: './tests/web',
  use: { baseURL: 'http://127.0.0.1:7411', channel: process.env.PLAYWRIGHT_CHANNEL || undefined, viewport: { width: 1440, height: 1000 } },
  webServer: { command: 'node tests/web/serve.cjs', url: 'http://127.0.0.1:7411' },
});
