import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ageBandOf, isPathAllowed, nextRoute, validateBirthDate, validateInterests, validateProfileStep1, passwordHints, type EntryState,
} from '../../src/core/onboarding';
import { handleDemoAction, DEMO_WRITE_ACTIONS } from '../../src/core/demo';

const NOW = new Date('2026-12-09T03:00:00Z'); // KST 2026-12-09

const base: EntryState = { session: 'user', emailVerified: true, hasProfile: true, status: 'active', draftConsentsComplete: true, reconsentNeeded: [] };

// ── 입장 경로 ──────────────────────────────────────────
test('A-06 로그인 없으면 로그인 화면, 둘러보기는 로그인 · 동의 없이 홈', () => {
  assert.equal(nextRoute({ ...base, session: 'none' }), '/login');
  assert.equal(nextRoute({ ...base, session: 'demo', hasProfile: false, draftConsentsComplete: false }), '/(tabs)');
});

test('흐름: 로그인 → 동의 → 프로필 → 홈 (이메일 인증 전에는 인증 안내)', () => {
  const fresh = { ...base, hasProfile: false, draftConsentsComplete: false };
  assert.equal(nextRoute({ ...fresh, emailVerified: false }), '/verify');
  assert.equal(nextRoute(fresh), '/consent');
  assert.equal(nextRoute({ ...fresh, draftConsentsComplete: true }), '/profile');
  assert.equal(nextRoute(base), '/(tabs)');
});

test('프로필이 있으면 동의 임시 상태와 상관없이 홈, 약관 버전이 바뀌면 재동의', () => {
  assert.equal(nextRoute({ ...base, draftConsentsComplete: false }), '/(tabs)');
  assert.equal(nextRoute({ ...base, reconsentNeeded: ['privacy'] }), '/reconsent');
});

test('정지 · 영구 정지는 정지 화면, 제한(restricted)은 홈', () => {
  assert.equal(nextRoute({ ...base, status: 'suspended' }), '/suspended');
  assert.equal(nextRoute({ ...base, status: 'banned' }), '/suspended');
  assert.equal(nextRoute({ ...base, status: 'restricted' }), '/(tabs)');
  assert.equal(nextRoute({ ...base, status: 'suspended', reconsentNeeded: ['terms'] }), '/suspended');
});

// ── 생년월일 · 연령대 ─────────────────────────────────
test('A-02 만 14세 경계: 생일 전날은 불가, 생일 당일은 가능', () => {
  assert.deepEqual(validateBirthDate('2012-12-10', NOW), { ok: false, reason: 'too_young' });
  assert.deepEqual(validateBirthDate('2012-12-09', NOW), { ok: true });
  assert.deepEqual(validateBirthDate('2013-06-01', NOW), { ok: false, reason: 'too_young' });
});

test('A-02 생년월일 형식 · 없는 날짜 · 미래 · 너무 옛날은 거부', () => {
  for (const v of ['', '2000-13-01', '2001-02-29', '2000/01/01', '2027-01-01', '1900-01-01']) {
    assert.equal(validateBirthDate(v, NOW).ok, false, v);
  }
  assert.equal(validateBirthDate('2000-02-29', NOW).ok, true);
});

test('A-02 화면에는 계산된 연령대만 — 10대 · 20대 · 30대 · 40대 이상', () => {
  assert.equal(ageBandOf('2012-12-09', NOW), 'teens');   // 만 14
  assert.equal(ageBandOf('2007-12-10', NOW), 'teens');   // 만 18 (생일 전)
  assert.equal(ageBandOf('2006-12-09', NOW), 'twenties'); // 만 20
  assert.equal(ageBandOf('1997-12-09', NOW), 'twenties'); // 만 29
  assert.equal(ageBandOf('1996-12-09', NOW), 'thirties'); // 만 30
  assert.equal(ageBandOf('1986-12-09', NOW), 'forties_plus'); // 만 40
  assert.equal(ageBandOf('1960-01-01', NOW), 'forties_plus');
  assert.equal(ageBandOf('2020-01-01', NOW), null);       // 14세 미만은 연령대 없음
  assert.equal(ageBandOf('bad', NOW), null);
});

// ── 프로필 1단계 ─────────────────────────────────────
const ok1 = { nickname: 'Dongi_1', birthDate: '2000-05-05', gender: 'undisclosed', country: 'KR', nativeLanguage: 'ko', level: 'beginner', nicknameTaken: false } as const;

test('A-01 1단계가 모두 유효하면 통과, 하나라도 비면 막힌다', () => {
  assert.deepEqual(validateProfileStep1(ok1, NOW), { ok: true, errors: {} });
  assert.equal(validateProfileStep1({ ...ok1, nickname: 'a' }, NOW).errors.nickname, 'too_short');
  assert.equal(validateProfileStep1({ ...ok1, nickname: 'a b' }, NOW).errors.nickname, 'bad_chars');
  assert.equal(validateProfileStep1({ ...ok1, nickname: '운영자' }, NOW).errors.nickname, 'banned');
  assert.equal(validateProfileStep1({ ...ok1, nicknameTaken: true }, NOW).errors.nickname, 'taken');
  assert.equal(validateProfileStep1({ ...ok1, birthDate: '2015-01-01' }, NOW).errors.birthDate, 'too_young');
  assert.equal(validateProfileStep1({ ...ok1, birthDate: '' }, NOW).errors.birthDate, 'invalid');
  assert.equal(validateProfileStep1({ ...ok1, gender: null }, NOW).ok, false);
  assert.equal(validateProfileStep1({ ...ok1, country: null }, NOW).ok, false);
});

test('A-01 성별 "선택 안 함"도 유효한 선택이다', () => {
  assert.equal(validateProfileStep1({ ...ok1, gender: 'undisclosed' }, NOW).ok, true);
  assert.equal(validateProfileStep1({ ...ok1, gender: 'robot' as never }, NOW).ok, false);
});

// ── 프로필 2단계 · 비밀번호 힌트 ───────────────────────
test('A-01 관심사는 3개 이상(중복 제외)', () => {
  assert.equal(validateInterests(['a', 'b']).ok, false);
  assert.equal(validateInterests(['a', 'a', 'b']).ok, false);
  assert.equal(validateInterests(['a', 'b', 'c']).ok, true);
});

test('A-06 비밀번호 입력 중 힌트: 8자 · 영문 · 숫자 각각 충족 여부', () => {
  assert.deepEqual(passwordHints('abc'), { length: false, letter: true, digit: false });
  assert.deepEqual(passwordHints('abcd1234'), { length: true, letter: true, digit: true });
  assert.deepEqual(passwordHints('12345678'), { length: true, letter: false, digit: true });
});

// ── 둘러보기 쓰기 차단 ────────────────────────────────
test('A-09 둘러보기에서 쓰기 동작은 전부 가입 유도 시트만 — 실행하지 않는다', () => {
  for (const a of DEMO_WRITE_ACTIONS) assert.deepEqual(handleDemoAction(a), { execute: false, signupPrompt: true }, a);
  assert.deepEqual(handleDemoAction('browse'), { execute: true, signupPrompt: false });
});

// ── 접근 가드 ────────────────────────────────────────

test('가드: 로그인 전에는 로그인 · 이메일 화면만, 홈 · 설정 · 알림은 막는다', () => {
  assert.equal(isPathAllowed('/login', '/login'), true);
  assert.equal(isPathAllowed('/login', '/email'), true);
  for (const p of ['/', '/settings', '/notifications', '/league', '/consent', '/profile', '/admin']) assert.equal(isPathAllowed('/login', p), false, p);
});

test('가드: 동의 전에는 프로필 화면에 못 들어가고, 완료한 사용자는 가입 화면으로 못 돌아간다', () => {
  assert.equal(isPathAllowed('/consent', '/profile'), false);
  assert.equal(isPathAllowed('/profile', '/interests'), true);
  for (const p of ['/login', '/email', '/consent', '/profile', '/interests', '/verify', '/reconsent', '/suspended']) assert.equal(isPathAllowed('/(tabs)', p), false, p);
  for (const p of ['/', '/learn', '/my', '/settings', '/settings/privacy', '/notifications']) assert.equal(isPathAllowed('/(tabs)', p), true, p);
});

test('가드: 정지 · 재동의 사용자는 해당 화면만', () => {
  assert.equal(isPathAllowed('/suspended', '/suspended'), true);
  assert.equal(isPathAllowed('/suspended', '/'), false);
  assert.equal(isPathAllowed('/reconsent', '/reconsent'), true);
  assert.equal(isPathAllowed('/reconsent', '/settings'), false);
});

test('가드: UI 카탈로그(/dev/ui)는 개발용이라 어떤 상태에서도 열린다', () => {
  assert.equal(isPathAllowed('/login', '/dev/ui'), true);
  assert.equal(isPathAllowed('/suspended', '/dev/ui'), true);
});
