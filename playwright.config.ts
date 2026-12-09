import { defineConfig } from '@playwright/test';

// 웹 export 결과(dist/)를 정적 서버로 띄워 테스트한다. 먼저 `npm run export:web`.
const PORT = 8081;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 2,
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
    command: `npx serve dist -s --no-compression -l ${PORT}`,
    url: `http://localhost:${PORT}/index.html`,   // 정적 파일이 실제로 서빙될 때까지 기다린다
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
