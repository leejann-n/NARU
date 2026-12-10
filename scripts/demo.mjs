// 데모 실행: 모의 서버 모드(EXPO_PUBLIC_NARU_MOCK=1)로 웹을 빌드(dist-demo)하고 로컬 서버를 띄운다. `npm run demo`
// DEMO_SKIP_BUILD=1 이면 이미 만든 dist-demo를 그대로 쓴다. DEMO_PORT로 포트 변경(기본 8095).
import { spawnSync, spawn } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';

const PORT = process.env.DEMO_PORT ?? '8095';
const shell = process.platform === 'win32';

if (process.env.DEMO_SKIP_BUILD !== '1' || !existsSync('dist-demo/index.html')) {
  console.log('데모 빌드 중… (처음엔 1~3분 걸려요)');
  const r = spawnSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', 'dist-demo'], {
    stdio: 'inherit', shell, env: { ...process.env, EXPO_PUBLIC_NARU_MOCK: '1', CI: '1' },
  });
  if (r.status !== 0) process.exit(r.status ?? 1);
  writeFileSync('dist-demo/_redirects', '/* /index.html 200\n');   // 배포할 때(Netlify Drop)도 그대로 쓸 수 있다
}

const srv = spawn('npx', ['serve', 'dist-demo', '-s', '--no-compression', '-l', PORT], { stdio: ['ignore', 'ignore', 'inherit'], shell });
console.log(`\n✅ 데모가 떴어요 → http://localhost:${PORT}\n   (처음 화면에서 "둘러보기" 또는 설정 > 데모 도구로 계정을 바꿔 볼 수 있어요 · 종료: Ctrl+C)\n`);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { srv.kill(); process.exit(0); });
srv.on('exit', (c) => process.exit(c ?? 0));
