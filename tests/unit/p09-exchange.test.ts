import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chatState, isRequestExpired, judgeAiCall, pairKey } from '../../src/core/exchange';
import { friendRequestCost, isRecommendationBlurred } from '../../src/core/limits';
import { filterCandidates, rankCandidates, recommendationReasons, type MatchCandidate, type MatchSeeker } from '../../src/core/matching';
import { chatSafetyDecision } from '../../src/core/chatSafety';
import { AI_DAILY_LIMIT } from '../../src/core/constants';
import { findCorrection, isRefusable, scriptedProvider } from '../../src/features/ai/provider';
import { EXCHANGE_PEOPLE } from '../../src/features/exchange/people';
import { AI_CHARACTERS } from '../../src/features/world/seed';

const none = { isBlocked: () => false };
const me: MatchSeeker = { id: 'me', nativeLanguage: 'ko', learningLanguage: 'ja', cohort: 'adult', status: 'active', interests: ['kpop', 'food'] };
const cand = (id: string, o: Partial<MatchCandidate> = {}): MatchCandidate => ({
  id, nativeLanguage: 'ja', learningLanguage: 'ko', cohort: 'adult', status: 'active', interests: [], activeDays7d: 3, rp: 10, relation: 'none', ...o,
});

test('X-01 후보 필터: 언어 짝 · 그룹 · 차단 · 기존 친구/대기를 모두 거른다', () => {
  const list = [
    cand('ok'),
    cand('same-native', { nativeLanguage: 'ko', learningLanguage: 'ja' }),
    cand('minor', { cohort: 'minor' }),
    cand('blocked'),
    cand('friend', { relation: 'friend' }),
    cand('pending', { relation: 'pending' }),
    cand('suspended', { status: 'suspended' }),
  ];
  const ctx = { isBlocked: (x: string, y: string) => x === 'me' && y === 'blocked' };
  assert.deepEqual(filterCandidates(me, list, ctx).map((c) => c.id), ['ok']);
});

test('X-02 추천 이유에는 공통 관심사 · 상대가 잘 아는 것 · 내가 알려줄 수 있는 것만 있고 나이 · 성별 · 외모가 없다', () => {
  const r = recommendationReasons({ interests: ['kpop', 'food'] }, { interests: ['anime', 'kpop'] });
  assert.deepEqual(Object.keys(r).sort(), ['common', 'iCanTeach', 'theyKnow']);
  assert.deepEqual(r.common, ['kpop']);
  assert.deepEqual(r.theyKnow, ['kpop', 'anime']);
  assert.deepEqual(r.iCanTeach, ['kpop', 'food']);
  assert.doesNotMatch(JSON.stringify(r), /age|gender|birth|appearance|나이|성별|외모/i);
  // 입력 타입에도 금지 필드가 없다 — 데모 사람 시드도 마찬가지
  for (const p of EXCHANGE_PEOPLE) assert.deepEqual(Object.keys(p).filter((k) => /age|gender|birth|photo|appearance/i.test(k)), []);
});

test('X-02 정렬: 공통 관심사가 많은 사람이 앞', () => {
  const ranked = rankCandidates(me, [cand('a', { interests: ['food'] }), cand('b', { interests: ['kpop', 'food'] }), cand('c')], none);
  assert.deepEqual(ranked.map((r) => r.id), ['b', 'a', 'c']);
});

test('X-03 무료 10명 → 11번째부터 가림, 토큰으로 5명 더 보면 15번째까지 보인다', () => {
  assert.equal(isRecommendationBlurred(10, 0), false);
  assert.equal(isRecommendationBlurred(11, 0), true);
  assert.equal(isRecommendationBlurred(15, 1), false);
  assert.equal(isRecommendationBlurred(16, 1), true);
});

test('X-04 신청 비용: 3번째까지 무료, 4번째부터 토큰 5', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(friendRequestCost), [0, 0, 0, 5, 5]);
});

test('X-05 · X-09 채팅 상태: 비친구는 거부, 친구라도 상호작용 불가(그룹 변경 · 차단)면 읽기 전용', () => {
  const a = { id: 'a', cohort: 'adult' as const, status: 'active' as const };
  const b = { id: 'b', cohort: 'adult' as const, status: 'active' as const };
  assert.equal(chatState(a, b, false, none), 'not_friends');
  assert.equal(chatState(a, b, true, none), 'open');
  assert.equal(chatState(a, { ...b, cohort: 'minor' }, true, none), 'read_only');
  assert.equal(chatState(a, b, true, { isBlocked: (x, y) => x === 'b' && y === 'a' }), 'read_only');
  assert.equal(chatState(a, { ...b, status: 'suspended' }, true, none), 'read_only');
});

test('X-08 신청은 7일 뒤 만료', () => {
  const now = Date.parse('2026-12-10T00:00:00Z');
  assert.equal(isRequestExpired('2026-12-03T00:00:01Z', now, 7), false);
  assert.equal(isRequestExpired('2026-12-02T23:59:59Z', now, 7), true);
});

test('X-09 연락처: 성인은 경고(보낼 수 있음), 미성년은 차단', () => {
  assert.equal(chatSafetyDecision('카톡 아이디 naru_123', 'adult').action, 'warn');
  assert.equal(chatSafetyDecision('카톡 아이디 naru_123', 'minor').action, 'block');
  assert.equal(chatSafetyDecision('공일공 일이삼사 오육칠팔', 'minor').action, 'block');
  assert.equal(chatSafetyDecision('오늘 뭐 먹었어?', 'minor').action, 'allow');
});

test('AI4 새 AI 호출은 일 60건까지, 캐시된 번역을 다시 보는 것은 세지 않고 한도가 차도 허용', () => {
  assert.deepEqual(judgeAiCall(AI_DAILY_LIMIT - 1, { kind: 'chat' }), { allowed: true, counts: true });
  assert.deepEqual(judgeAiCall(AI_DAILY_LIMIT, { kind: 'chat' }), { allowed: false, counts: true });
  assert.deepEqual(judgeAiCall(AI_DAILY_LIMIT, { kind: 'translation', cachedTranslation: true }), { allowed: true, counts: false });
  assert.deepEqual(judgeAiCall(AI_DAILY_LIMIT, { kind: 'translation', cachedTranslation: false }), { allowed: false, counts: true });
});

test('X-07 AI 대본 공급자: 연락처 · 성적 · 폭력 요청은 거절, 미성년은 더 엄격', async () => {
  assert.equal(isRefusable('전화번호 알려 줘', 'adult'), true);
  assert.equal(isRefusable('LINE ID 알려 줘', 'adult'), true);
  assert.equal(isRefusable('같이 술 마시자', 'adult'), false);
  assert.equal(isRefusable('같이 술 마시자', 'minor'), true);
  const r = await scriptedProvider.chat({ characterId: 'ai-friend', language: 'ko', turn: 0, text: '전화번호 알려 줘', cohort: 'adult' });
  assert.equal(r.refused, true);
  assert.doesNotMatch(r.reply, /\d{3}/);
});

test('X-07 AI 응답은 항상 {reply, translation}이고, 교정은 자연스러운 대안과 설명이 있다', async () => {
  const r = await scriptedProvider.chat({ characterId: 'ai-kenta', language: 'ja', turn: 1, text: '鬼滅の刃を見てるぜ！', cohort: 'adult' });
  assert.ok(r.reply && r.translation);
  assert.equal(r.correction?.better, '鬼滅の刃を見てるよ！');
  assert.ok(r.correction?.why_ko && r.correction?.why_ja);
  assert.equal(findCorrection('こんにちは', 'ja'), undefined);
});

test('X-07 캐릭터: 미성년이 쓸 수 있는 캐릭터가 두 언어 모두 있다', () => {
  for (const lang of ['ko', 'ja'] as const) assert.ok(AI_CHARACTERS.filter((c) => c.language === lang && c.minor_ok).length >= 1, lang);
});

test('X-01 데모 사람: 그룹 · 언어 짝마다 15명 이상이라 하루 10명 + 5명 더 보기를 채울 수 있다', () => {
  for (const cohort of ['adult', 'minor'] as const) {
    for (const native of ['ko', 'ja'] as const) {
      const n = EXCHANGE_PEOPLE.filter((p) => p.cohort === cohort && p.native === native).length;
      assert.ok(n >= 15, `${cohort}/${native}: ${n}`);
    }
  }
  assert.equal(new Set(EXCHANGE_PEOPLE.map((p) => p.id)).size, EXCHANGE_PEOPLE.length);
});

test('채팅 상자 키는 순서와 무관', () => assert.equal(pairKey('a', 'b'), pairKey('b', 'a')));
