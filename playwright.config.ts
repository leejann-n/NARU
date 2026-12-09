import { defineConfig } from '@playwright/test';

// 모의 서버로 빌드한 웹(dist-e2e/)을 정적 서버로 띄워 테스트한다. scripts/e2e-server.mjs 가 빌드 + 서빙을 한다.
// 이미 빌드했다면 E2E_SKIP_BUILD=1 로 건너뛸 수 있다.
const PORT = Number(process.env.E2E_PORT ?? 8091);

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 2,
  expect: { timeout: 15_000 },
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 375, height: 812 },
    // 진입 애니메이션(reanimated entering)이 느린 첫 로드에서 내용을 숨긴 채 남는 경우가 있어, E2E는 모션 줄임으로 돌린다.
    reducedMotion: 'reduce',
    launchOptions: {
      args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
    },
  },
  webServer: {
    command: 'node scripts/e2e-server.mjs',
    env: { E2E_PORT: String(PORT) },
    url: `http://localhost:${PORT}/index.html`,   // 정적 파일이 실제로 서빙될 때까지 기다린다
    reuseExistingServer: false,   // 늘 모의 서버 빌드로 띄운다(프로덕션 dist 서버를 재사용하지 않는다)
    timeout: 300_000,
  },
});
