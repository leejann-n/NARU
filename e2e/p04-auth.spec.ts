import { test, expect, type Page } from '@playwright/test';
import { mockCalls, openPage, seedReadyUser } from './helpers';

// P04: 로그인 · 동의 · 프로필 · 둘러보기 · 설정. 모의 서버(EXPO_PUBLIC_NARU_MOCK=1)로 돈다.

async function pickBirth(page: Page, y: number, m: number, d: number) {
  await page.getByRole('button', { name: `${y}년`, exact: true }).click();
  await page.getByRole('button', { name: `${m}월`, exact: true }).click();
  await page.getByRole('button', { name: `${d}일`, exact: true }).click();
}

async function signUpAndLogin(page: Page, email: string) {
  await openPage(page, '/');
  await expect(page.getByTestId('screen-login')).toBeVisible();
  await page.getByTestId('login-email').click();
  await page.getByRole('tab', { name: '가입' }).click();
  await page.getByTestId('email-input').fill(email);
  await page.getByTestId('password-input').fill('Passw0rd1');
  await page.getByTestId('email-submit').click();
  await expect(page.getByRole('heading', { name: '메일을 확인해 주세요' })).toBeVisible();
  await page.getByTestId('email-sent-login').click();
  await page.getByTestId('email-input').fill(email);
  await page.getByTestId('password-input').fill('Passw0rd1');
  await page.getByTestId('email-submit').click();
  await expect(page.getByTestId('screen-consent')).toBeVisible();
}

test('(1) 이메일 가입 전체 흐름: 가입 → 인증 안내 → 로그인 → 동의 → 프로필 1 · 2단계 → 홈', async ({ page }) => {
  await signUpAndLogin(page, 'new.user@test.dev');
  await page.getByTestId('consent-all').click();
  await page.getByTestId('consent-next').click();

  await expect(page.getByTestId('screen-profile')).toBeVisible();
  await page.getByTestId('nickname-input').fill('Mina_01');
  await expect(page.getByText('사용할 수 있어요.')).toBeVisible();
  const year = new Date().getFullYear() - 25;
  await pickBirth(page, year, 5, 5);
  await expect(page.getByTestId('birth-band')).toHaveText('내 연령대: 20대');
  await page.getByTestId('gender-undisclosed').click();
  await page.getByTestId('country-KR').click();
  await expect(page.getByTestId('native-ko')).toHaveAttribute('aria-pressed', 'true');   // 모국어 기본값 = 국적 언어
  await expect(page.getByTestId('learning-readonly')).toContainText('日本語');   // 배우는 언어는 모국어의 반대로 자동
  await page.getByTestId('level-beginner').click();
  await page.getByTestId('profile-next').click();

  await expect(page.getByTestId('screen-interests')).toBeVisible();
  await expect(page.getByTestId('interests-finish')).toBeDisabled();
  for (const id of ['travel', 'food', 'music']) await page.getByTestId(`interest-${id}`).click();
  await page.getByTestId('interests-finish').click();

  await expect(page.getByTestId('screen-home')).toBeVisible();
  const calls = await mockCalls(page);
  expect(calls).toContain('complete_profile');
});

test('(2) 만 13세 생년월일 → "만 14세부터 가입할 수 있어요" · 진행 불가', async ({ page }) => {
  await signUpAndLogin(page, 'young.user@test.dev');
  await page.getByTestId('consent-all').click();
  await page.getByTestId('consent-next').click();
  await page.getByTestId('nickname-input').fill('Young_01');
  await page.getByTestId('gender-male').click();
  await page.getByTestId('country-KR').click();
  await page.getByTestId('level-beginner').click();
  await pickBirth(page, new Date().getFullYear() - 13, 12, 31);
  await expect(page.getByTestId('birth-too-young')).toHaveText('만 14세부터 가입할 수 있어요.');
  await expect(page.getByTestId('profile-next')).toBeDisabled();
  await expect(page.getByTestId('birth-band')).toHaveCount(0);   // 14세 미만에게는 연령대도 보여 주지 않는다
});

test('(3) 필수 동의를 다 체크하기 전에는 다음으로 갈 수 없다 (마케팅만으로도 불가)', async ({ page }) => {
  await signUpAndLogin(page, 'consent.user@test.dev');
  const next = page.getByTestId('consent-next');
  await expect(next).toBeDisabled();
  await page.getByTestId('consent-marketing').click();
  await expect(next).toBeDisabled();
  for (const k of ['terms', 'privacy', 'overseas_transfer']) await page.getByTestId(`consent-${k}`).click();
  await expect(next).toBeDisabled();
  await page.getByTestId('consent-age14').click();
  await expect(next).toBeEnabled();
  await page.getByTestId('consent-age14').click();   // 하나를 풀면 다시 막힌다
  await expect(next).toBeDisabled();
  // 전문 시트
  await page.getByRole('button', { name: /서비스 이용약관.*전문 보기/ }).click();
  await expect(page.getByTestId('legal-sheet')).toContainText('초안');
});

test('(4) 테스트 계정으로 둘러보기: 데모 배지 · 쓰기는 가입 유도 시트만 · 서버 기록 없음', async ({ page }) => {
  await openPage(page, '/');
  await page.getByTestId('login-demo').click();
  await expect(page.getByTestId('screen-home')).toBeVisible();
  await expect(page.getByLabel('데모').first()).toBeVisible();
  await expect(page.getByTestId('demo-sentence')).toBeVisible();

  await page.getByTestId('demo-record').click();
  await expect(page.getByTestId('demo-signup-sheet')).toBeVisible();
  await page.getByTestId('demo-signup-later').click();
  await expect(page.getByTestId('demo-signup-sheet')).toHaveCount(0);
  await page.getByTestId('demo-mission-0').click();
  await expect(page.getByTestId('demo-signup-sheet')).toBeVisible();
  await page.getByTestId('demo-signup-later').click();

  // 다른 탭에서도 데모 배지
  await page.getByRole('tab', { name: '교류' }).click();
  await expect(page.getByLabel('데모').first()).toBeVisible();

  await page.getByRole('tab', { name: '홈' }).click();

  // 서버로 간 것은 demo_browse 조회뿐, 기기 저장소에는 계정 · 동의 · 프로필이 없다
  const calls = await mockCalls(page);
  expect(calls.length).toBeGreaterThan(0);
  expect(calls.every((c) => c.startsWith('demo_browse'))).toBe(true);
  const db = await page.evaluate(() => localStorage.getItem('naru.mock.db'));
  expect(db === null || (JSON.parse(db).users.length === 0 && Object.keys(JSON.parse(db).profiles).length === 0)).toBe(true);

  // 가입 유도 → 로그인 화면
  await page.getByTestId('demo-record').click();
  await page.getByTestId('demo-signup-cta').click();
  await expect(page.getByTestId('screen-login')).toBeVisible();
});

test('(5) 언어: 로그인 화면 토글 → 새로고침해도 유지 · 설정에서 바꿔도 유지', async ({ page }) => {
  await openPage(page, '/');
  await page.getByTestId('lang-toggle').click();
  await expect(page.getByTestId('login-apple')).toContainText('Appleで続ける');
  await page.reload();
  await expect(page.getByTestId('login-apple')).toContainText('Appleで続ける');
  expect(await page.evaluate(() => localStorage.getItem('naru.locale'))).toBe('ja');
});

test('(5b) 설정에서 日本語로 바꾸면 서버(프로필)에도 저장되고 새로고침 뒤에도 유지된다', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/settings');
  await expect(page.getByTestId('screen-settings')).toBeVisible();
  await page.getByRole('tab', { name: '日本語' }).click();
  await expect(page.getByRole('heading', { name: '設定' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: '設定' })).toBeVisible();
  const db = JSON.parse((await page.evaluate(() => localStorage.getItem('naru.mock.db')))!);
  expect(db.profiles.u1.ui_language).toBe('ja');
});

test('(6) 테마: 다크로 바꾸고 새로고침해도 유지 (기기 + 프로필)', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/settings');
  await page.getByRole('tab', { name: '다크' }).click();
  await page.reload();
  await expect(page.getByRole('tab', { name: '다크' })).toHaveAttribute('aria-selected', 'true');
  expect(await page.evaluate(() => localStorage.getItem('naru.theme'))).toBe('dark');
  const db = JSON.parse((await page.evaluate(() => localStorage.getItem('naru.mock.db')))!);
  expect(db.profiles.u1.theme).toBe('dark');
});

test('재가입 차단된 계정은 프로필 완료 때 거부 문구를 본다', async ({ page }) => {
  await signUpAndLogin(page, 'banned.user@test.dev');
  await page.getByTestId('consent-all').click();
  await page.getByTestId('consent-next').click();
  await page.getByTestId('nickname-input').fill('Banned_01');
  await pickBirth(page, new Date().getFullYear() - 25, 5, 5);
  await page.getByTestId('gender-female').click();
  await page.getByTestId('country-JP').click();
  await page.getByTestId('level-beginner').click();
  await page.getByTestId('profile-next').click();
  for (const id of ['travel', 'food', 'music']) await page.getByTestId(`interest-${id}`).click();
  await page.getByTestId('interests-finish').click();
  await expect(page.getByTestId('interests-error')).toHaveText('이 계정으로는 가입할 수 없어요.');
});

test('약관 버전이 바뀌면 재동의 화면, 동의하면 홈', async ({ page }) => {
  await seedReadyUser(page, { legalVersionBump: { privacy: 2 } });
  await openPage(page, '/');
  await expect(page.getByTestId('screen-reconsent')).toBeVisible();
  await page.getByTestId('reconsent-agree').click();
  await expect(page.getByTestId('screen-home')).toBeVisible();
});

test('가드: 로그인 전에 /settings 같은 안쪽 주소로 가면 로그인 화면으로 돌아간다', async ({ page }) => {
  await openPage(page, '/settings');
  await expect(page.getByTestId('screen-login')).toBeVisible();
  await openPage(page, '/consent');
  await expect(page.getByTestId('screen-login')).toBeVisible();
});

test('설정: 개인정보 — 마케팅 동의 철회 · 내 데이터 내려받기', async ({ page }) => {
  await seedReadyUser(page);
  await openPage(page, '/settings/privacy');
  await expect(page.getByTestId('screen-privacy')).toBeVisible();
  await expect(page.getByText('동의 내역').first()).toBeVisible();
  await page.getByTestId('marketing-switch').click();
  await expect.poll(async () => (await mockCalls(page)).includes('record_consent')).toBe(true);
  await page.getByTestId('marketing-switch').click();
  await expect.poll(async () => (await mockCalls(page)).includes('withdraw_consent')).toBe(true);
  const dl = page.waitForEvent('download');
  await page.getByTestId('export-data').click();
  expect((await dl).suggestedFilename()).toBe('naru-my-data.json');
});
