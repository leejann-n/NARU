import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canRecord, canSignUp, consentsNeedingReconsent } from '../../src/core/consent';
import { validateEmail, validatePassword } from '../../src/core/auth';
import {
  defaultNativeLanguage, learningLanguageFor, nicknameKey, isNicknameTaken, validateNickname,
} from '../../src/core/profile';

const rec = (type: string, version = 'v1', withdrawnAt: string | null = null) => ({ type, version, agreedAt: '2026-12-09T00:00:00Z', withdrawnAt }) as never;
const REQUIRED = ['terms', 'privacy', 'overseas_transfer', 'age14'];

test('A-07 필수 동의 4종이 모두 있어야 가입 가능', () => {
  assert.equal(canSignUp(REQUIRED.map((t) => rec(t))), true);
  assert.equal(canSignUp(REQUIRED.slice(0, 3).map((t) => rec(t))), false);
});

test('A-07 선택 동의(마케팅)만으로는 가입 불가, 마케팅 거부는 영향 없음', () => {
  assert.equal(canSignUp([rec('marketing')]), false);
  assert.equal(canSignUp(REQUIRED.map((t) => rec(t))), true);
});

test('A-07 철회된 필수 동의는 없는 것으로 본다', () => {
  const list = REQUIRED.map((t) => rec(t, 'v1', t === 'privacy' ? '2026-12-10T00:00:00Z' : null));
  assert.equal(canSignUp(list), false);
});

test('A-07 철회 뒤 다시 동의하면 최신 기록이 유효', () => {
  const withdrawn = { ...(rec('voice') as object), agreedAt: '2026-12-01T00:00:00Z', withdrawnAt: '2026-12-02T00:00:00Z' } as never;
  const again = { ...(rec('voice') as object), agreedAt: '2026-12-05T00:00:00Z' } as never;
  assert.equal(canRecord([withdrawn, again]), true);
  assert.equal(canRecord([again, withdrawn]), true);
});

test('A-07 음성 동의 없이는 녹음 불가, 철회하면 다시 잠김', () => {
  assert.equal(canRecord(REQUIRED.map((t) => rec(t))), false);
  assert.equal(canRecord([rec('voice')]), true);
  assert.equal(canRecord([rec('voice', 'v1', '2026-12-10T00:00:00Z')]), false);
});

test('A-07 약관 버전이 바뀌면 재동의가 필요한 종류만 알려 준다', () => {
  const list = [rec('terms', 'v1'), rec('privacy', 'v2'), rec('overseas_transfer', 'v1'), rec('age14', 'v1')];
  assert.deepEqual(consentsNeedingReconsent(list, { terms: 'v2', privacy: 'v2', overseas_transfer: 'v1', age14: 'v1' }), ['terms']);
});

test('A-06 이메일 형식 검증', () => {
  assert.equal(validateEmail('a@b.co').ok, true);
  for (const bad of ['', 'abc', 'a@b', '@b.com', 'a b@c.com']) assert.equal(validateEmail(bad).ok, false, bad);
});

test('A-06 비밀번호: 8자 이상 + 영문 + 숫자', () => {
  assert.equal(validatePassword('abcd1234').ok, true);
  assert.equal(validatePassword('abc1234').ok, false); // 7자
  assert.equal(validatePassword('abcdefgh').ok, false); // 숫자 없음
  assert.equal(validatePassword('12345678').ok, false); // 영문 없음
});

test('A-01 닉네임 길이: 1자 ✗ · 2자 ✓ · 12자 ✓ · 13자 ✗', () => {
  assert.equal(validateNickname('나').ok, false);
  assert.equal(validateNickname('나루').ok, true);
  assert.equal(validateNickname('a'.repeat(12)).ok, true);
  assert.equal(validateNickname('a'.repeat(13)).ok, false);
});

test('A-01 닉네임 허용 문자: 한글 · 히라가나 · 가타카나 · 한자 · 영문 · 숫자 · _', () => {
  for (const ok of ['나루_1', 'なる', 'ナル', 'ナルー', '成る', 'Naru9']) assert.equal(validateNickname(ok).ok, true, ok);
  for (const bad of ['na ru', 'na-ru', 'na@ru', '😀😀', 'na.ru']) assert.equal(validateNickname(bad).ok, false, bad);
});

test('A-01 금칙어는 대소문자 무관하게 막는다', () => {
  assert.equal(validateNickname('xxAdminxx').ok, false);
  assert.equal(validateNickname('운영자1').ok, false);
  assert.equal(validateNickname('공부왕').ok, true);
});

test('A-01 닉네임 중복은 대소문자 무시: Naru와 naru는 같다', () => {
  assert.equal(nicknameKey('Naru'), nicknameKey('naru'));
  assert.equal(isNicknameTaken('Naru', ['naru_fan', 'NARU']), true);
  assert.equal(isNicknameTaken('Naru', ['naru_fan']), false);
});

test('A-01 모국어 기본값은 국적, 배우는 언어는 항상 반대 (C9)', () => {
  assert.equal(defaultNativeLanguage('KR'), 'ko');
  assert.equal(defaultNativeLanguage('JP'), 'ja');
  assert.equal(learningLanguageFor('ko'), 'ja');
  assert.equal(learningLanguageFor('ja'), 'ko');
});
