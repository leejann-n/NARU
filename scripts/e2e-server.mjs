// E2E 서버: 모의 서버(EXPO_PUBLIC_NARU_MOCK=1)로 웹을 따로 export(dist-e2e)해서 띄운다. 프로덕션 export(dist)와 섞이지 않는다.
// E2E_SKIP_BUILD=1 이면 이미 만든 dist-e2e를 그대로 쓴다.
import { spawnSync, spawn } from 'node:child_process';
import { existsSync } from 'node:fs';

const PORT = process.env.E2E_PORT ?? '8091';
const shell = process.platform === 'win32';

if (process.env.E2E_SKIP_BUILD !== '1' || !existsSync('dist-e2e/index.html')) {
  const r = spawnSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', 'dist-e2e'], {
    stdio: 'inherit', shell, env: { ...process.env, EXPO_PUBLIC_NARU_MOCK: '1', CI: '1' },
  });
  if (r.status !== 0) process.exit(r.status ?? 1);
}
const srv = spawn('npx', ['serve', 'dist-e2e', '-s', '--no-compression', '-l', PORT], { stdio: 'inherit', shell });
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { srv.kill(); process.exit(0); });
srv.on('exit', (c) => process.exit(c ?? 0));
