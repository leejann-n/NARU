import { type Page } from '@playwright/test';

/** 글꼴(Pretendard)이 모두 로드될 때까지 기다린다 — 로드 전 스크린샷 · 레이아웃 흔들림 방지. */
const notes = new WeakMap<Page, string[]>();

/** 페이지의 오류 · 실패한 요청을 모아 둔다. 시간 초과 때 원인을 같이 보여 주기 위함. */
function watch(page: Page): string[] {
  let list = notes.get(page);
  if (!list) {
    list = [];
    notes.set(page, list);
    page.on('pageerror', (e) => list!.push(`pageerror: ${e.message}`));
    page.on('console', (m) => m.type() === 'error' && list!.push(`console.error: ${m.text()}`));
    page.on('requestfailed', (r) => list!.push(`requestfailed: ${r.url()} ${r.failure()?.errorText ?? ''}`));
  }
  return list;
}

export async function fontsReady(page: Page): Promise<void> {
  // document.fonts.ready 를 evaluate 로 기다리면 첫 로드에서 가끔 끝나지 않는다 → 상태를 폴링한다.
  await page.waitForFunction(() => document.fonts.size > 0 && document.fonts.status === 'loaded', undefined, { timeout: 20_000, polling: 100 }).catch(async (e) => {
    const state = await page.evaluate(() => `${document.fonts.status} ${[...document.fonts].map((f) => `${f.family}:${f.status}`).join(',')}`).catch(() => '(evaluate 실패)');
    throw new Error(`글꼴이 준비되지 않았다. ${String(e)}\n${state}\n${watch(page).join('\n')}`);
  });
}

/** 이동 → 글꼴 로드까지 기다린다. */
export async function openPage(page: Page, path: string): Promise<void> {
  // 'load'는 큰 글꼴 파일까지 기다려 느리다 → DOM만 기다리고, 글꼴은 아래에서 따로 기다린다.
  watch(page);
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await fontsReady(page);
}

const REQUIRED = ['terms', 'privacy', 'overseas_transfer', 'age14'];

/** 가입을 마친 모의 사용자를 기기 저장소에 미리 넣는다(처음 한 번만 — 새로고침 뒤 변경은 덮어쓰지 않는다). */
export async function seedReadyUser(page: Page, opts: { legalVersionBump?: Record<string, number>; consentVersion?: number } = {}): Promise<void> {
  const db = {
    users: [{ id: 'u1', email: 'ready@test.dev', password: 'Passw0rd1', verified: true, providers: ['email'] }],
    profiles: {
      u1: {
        id: 'u1', nickname: 'ReadyUser', country: 'kr', native_language: 'ko', learning_language: 'ja', level: 'beginner', interests: ['travel', 'food', 'music'], can_teach: [],
        ui_language: 'ko', theme: 'system', hide_from_league: false, status: 'active', suspended_until: null, birth_date: '1995-05-05', gender: 'undisclosed', cohort: 'adult',
      },
    },
    consents: { u1: REQUIRED.map((kind) => ({ kind, version: opts.consentVersion ?? 1, granted_at: '2026-12-01T00:00:00Z', withdrawn_at: null })) },
    sessionUserId: 'u1',
    legalVersionBump: opts.legalVersionBump,
  };
  await page.addInitScript((d) => {
    if (!localStorage.getItem('naru.mock.db')) localStorage.setItem('naru.mock.db', JSON.stringify(d));
  }, db);
}

/** 모의 서버로 간 호출 기록 (로컬 세션 확인은 빠져 있다). */
export function mockCalls(page: Page): Promise<string[]> {
  return page.evaluate(() => (globalThis as unknown as { __naruMockCalls?: string[] }).__naruMockCalls ?? []);
}
