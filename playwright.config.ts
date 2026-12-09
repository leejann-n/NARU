import { defineConfig } from '@playwright/test';

// 웹 export 결과(dist/)를 정적 서버로 띄워 테스트한다. 먼저 `npm run export:web`.
const PORT = 8081;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1,
  expect: { timeout: 15_000 },
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 375, height: 812 },
    launchOptions: {
      args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
    },
  },
  webServer: {
    command: `npx serve dist -s -l ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
