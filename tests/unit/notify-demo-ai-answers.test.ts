import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hasUnreadDot, unreadCount, validateNotificationPayload, isNotificationKind } from '../../src/core/notify';
import { handleDemoAction, isDemoWriteAction } from '../../src/core/demo';
import { aiBadgeFor, isAiAllowedOn } from '../../src/core/ai';
import { ageBandOf, missionVisibleTo, shouldCollapseAiExamples, answerIdentityVisibility, sortBandsForViewer } from '../../src/core/answers';
import { NOTIFICATION_KINDS } from '../../src/core/constants';

test('H-03 알림 kind는 7종이다', () => {
  assert.equal(NOTIFICATION_KINDS.length, 7);
  assert.equal(isNotificationKind('thanked'), true);
  assert.equal(isNotificationKind('push'), false);
});

test('H-03 안 읽은 알림이 있을 때만 점이 보인다', () => {
  const read = { kind: 'thanked', readAt: '2026-12-09T00:00:00Z' } as const;
  const unread = { kind: 'helpful', readAt: null } as const;
  assert.equal(unreadCount([read, unread, unread]), 2);
  assert.equal(hasUnreadDot([read]), false);
  assert.equal(hasUnreadDot([read, unread]), true);
  assert.equal(hasUnreadDot([]), false);
});

test('H-03 payload에 나이 · 성별 · 그룹 · 생년월일이 있으면 거부(중첩 포함)', () => {
  assert.equal(validateNotificationPayload({ nickname: '나루', flag: 'KR' }).ok, true);
  assert.deepEqual(validateNotificationPayload({ from: { nickname: 'a', Gender: 'f' }, cohort: 'minor' }), { ok: false, offending: ['from.Gender', 'cohort'] });
  assert.equal(validateNotificationPayload({ birth_date: '2000-01-01' }).ok, false);
});

test('H-03 payload 우회 차단: 배열 속 객체, dob · ageBand · is_minor 같은 변형 키', () => {
  assert.equal(validateNotificationPayload({ items: [{ birthdate: '2000-01-01' }] }).ok, false);
  for (const k of ['ageBand', 'dob', 'date_of_birth', 'birth_year', 'is_minor', 'viewerCohort', 'Age']) {
    assert.equal(validateNotificationPayload({ [k]: 1 }).ok, false, k);
  }
});

test('A-09 둘러보기: 쓰기 동작은 실행하지 않고 가입 유도 시트를 띄운다', () => {
  for (const a of ['record', 'evaluate', 'friend_request', 'message', 'save', 'report'] as const) {
    assert.equal(isDemoWriteAction(a), true);
    assert.deepEqual(handleDemoAction(a), { execute: false, signupPrompt: true });
  }
});

test('A-09 둘러보기: 읽기 동작은 그대로 실행되고 유도 시트가 없다', () => {
  assert.deepEqual(handleDemoAction('browse'), { execute: true, signupPrompt: false });
  assert.equal(isDemoWriteAction('browse'), false);
});

test('S-05 AI 생성 텍스트는 출처별 배지가 자동으로 붙는다', () => {
  assert.equal(aiBadgeFor({ aiGenerated: true, source: 'character' }), 'ai_character');
  assert.equal(aiBadgeFor({ aiGenerated: true, source: 'example' }), 'ai_example');
  assert.equal(aiBadgeFor({ aiGenerated: true, source: 'correction' }), 'ai_correction');
  assert.equal(aiBadgeFor({ aiGenerated: true, source: 'translation' }), 'ai_translation');
  assert.equal(aiBadgeFor({ aiGenerated: true, source: 'slang_draft' }), 'ai_draft');
  assert.equal(aiBadgeFor({ aiGenerated: false }), null);
});

test('S-05 ai_generated인데 출처가 없거나 모르면 조용히 넘어가지 않고 오류', () => {
  assert.throws(() => aiBadgeFor({ aiGenerated: true }));
  assert.throws(() => aiBadgeFor({ aiGenerated: true, source: 'mystery' as never }));
});

test('S-05 AI는 평가 · 추천 · 리그에 등장할 수 없다 (AI2)', () => {
  for (const s of ['evaluation', 'recommendation', 'league'] as const) assert.equal(isAiAllowedOn(s), false);
  assert.equal(isAiAllowedOn('recommendations'), false); // 모르는 화면 이름도 거부
  assert.equal(isAiAllowedOn('chat_practice'), true);
});

test('L-05 연령대 묶기: 19세=10대, 20세=20대, 39세=30대, 40세=40대 이상', () => {
  const now = new Date('2026-12-09T12:00:00+09:00');
  assert.equal(ageBandOf('2007-12-09', now), 'teens'); // 19
  assert.equal(ageBandOf('2006-12-09', now), '20s'); // 20
  assert.equal(ageBandOf('1987-12-10', now), '30s'); // 39
  assert.equal(ageBandOf('1986-12-09', now), '40plus'); // 40
});

test('L-05 고른 연령대(기본: 내 연령대)가 맨 앞, 공통이 그 다음', () => {
  assert.deepEqual(sortBandsForViewer('30s'), ['30s', 'common', 'teens', '20s', '40plus']);
});

test('L-06 AI 예시는 국기 · 이름을 보이지 않고, 원어민은 보인다', () => {
  assert.deepEqual(answerIdentityVisibility('ai_example'), { showFlag: false, showName: false, showAiBadge: true });
  assert.deepEqual(answerIdentityVisibility('native'), { showFlag: true, showName: true, showAiBadge: false });
});

test('L-02 원어민 답변이 3개 이상 쌓이면 AI 예시는 접힌다', () => {
  assert.equal(shouldCollapseAiExamples(2), false);
  assert.equal(shouldCollapseAiExamples(3), true);
});

test('L-02 미성년에게 성인 지향 미션은 숨기고, user_question은 같은 그룹에만 보인다 (L3 · L4)', () => {
  assert.equal(missionVisibleTo({ origin: 'curated', minCohort: 'adult' }, 'minor'), false);
  assert.equal(missionVisibleTo({ origin: 'curated', minCohort: 'adult' }, 'adult'), true);
  assert.equal(missionVisibleTo({ origin: 'curated' }, 'minor'), true);
  assert.equal(missionVisibleTo({ origin: 'user_question', cohortScope: 'minor' }, 'adult'), false);
  assert.equal(missionVisibleTo({ origin: 'user_question', cohortScope: 'minor' }, 'minor'), true);
});
