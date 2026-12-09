import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  decideGrant, evalXpAllowed, pairTargetId, rewardKey, signupTargetId, streak7TargetId, streakRewardDue, validateTargetId,
} from '../../src/core/reward';
import { aiUsage, friendRequestCost, isRecommendationBlurred, visibleRecommendationCount } from '../../src/core/limits';
import type { AccountStatus } from '../../src/core/types';

const read = <T>(f: string) => JSON.parse(readFileSync(new URL(`../cases/${f}`, import.meta.url), 'utf8')) as T;

type GrantCase = {
  name: string; currency: 'token' | 'xp' | 'rp'; amount: number; status: AccountStatus;
  earnedToday: number; balance: number; duplicate: boolean; expected: { outcome: string; applied: number };
};
for (const c of read<{ cases: GrantCase[] }>('reward.json').cases) {
  test(`R-03 R-04 R-05 decideGrant: ${c.name}`, () => {
    const key = 'k1';
    const r = decideGrant({
      key, existingKeys: new Set(c.duplicate ? [key] : []), currency: c.currency, amount: c.amount,
      status: c.status, earnedTodayTokens: c.earnedToday, balance: c.balance,
    });
    assert.deepEqual({ outcome: r.outcome, applied: r.applied }, c.expected);
  });
}

test('R-04 평가 XP는 하루 20건까지만 (20번째 허용, 21번째 거부)', () => {
  assert.equal(evalXpAllowed(19), true);
  assert.equal(evalXpAllowed(20), false);
});

test('R-03 보상 키 target_id는 빈 값 · 공백만이면 거부', () => {
  assert.equal(validateTargetId(''), false);
  assert.equal(validateTargetId('   '), false);
  assert.equal(validateTargetId('rec-1'), true);
  assert.throws(() => rewardKey({ userId: 'u', currency: 'token', reason: 'voice_eval', targetId: '' }));
  assert.throws(() => pairTargetId('', 'x'));
  assert.throws(() => pairTargetId('x', ' '));
});

test('R-03 보상 키 규칙: signup · 쌍 · 키 문자열', () => {
  assert.equal(signupTargetId(), 'signup');
  assert.equal(pairTargetId('u1', 'u2'), 'u1:u2');
  assert.equal(rewardKey({ userId: 'u', currency: 'token', reason: 'thanked', targetId: 'u1:u2' }), 'u|token|thanked|u1:u2');
});

test('R-03 7일 연속 보상: 7일째 지급(n=1), 13일째 없음, 14일째 지급(n=2)', () => {
  assert.equal(streakRewardDue(6), false);
  assert.equal(streakRewardDue(7), true);
  assert.equal(streakRewardDue(13), false);
  assert.equal(streakRewardDue(14), true);
  assert.equal(streakRewardDue(0), false);
  assert.equal(streak7TargetId('2026-12-01', 7), 'streak7:2026-12-01:1');
  assert.equal(streak7TargetId('2026-12-01', 13), null);
  assert.equal(streak7TargetId('2026-12-01', 14), 'streak7:2026-12-01:2');
});

test('R-03 연속이 끊긴 뒤 새 연속의 7일째는 시작 날짜가 달라 새 키', () => {
  assert.notEqual(streak7TargetId('2026-12-01', 7), streak7TargetId('2026-12-10', 7));
});

test('R-03 같은 연속의 같은 n 재지급은 토큰 · XP 모두 거부 (같은 키 규칙)', () => {
  const target = streak7TargetId('2026-12-01', 7)!;
  const tokenKey = rewardKey({ userId: 'u', currency: 'token', reason: 'streak7', targetId: target });
  const xpKey = rewardKey({ userId: 'u', currency: 'xp', reason: 'streak7', targetId: target });
  assert.notEqual(tokenKey, xpKey);
  for (const [key, amount, currency] of [[tokenKey, 10, 'token'], [xpKey, 30, 'xp']] as const) {
    const base = { key, currency, amount, status: 'active' as const, earnedTodayTokens: 0, balance: 0 };
    assert.equal(decideGrant({ ...base, existingKeys: new Set() }).applied, amount);
    assert.equal(decideGrant({ ...base, existingKeys: new Set([key]) }).outcome, 'duplicate');
  }
});

type Limits = {
  recommendationBlurred: { position: number; unlockedBatches: number; expected: boolean }[];
  friendRequestCost: { sentToday: number; expected: number }[];
  aiUsage: { usedToday: number; cached: boolean; expectedAllowed: boolean; expectedCounts: boolean }[];
};
const limits = read<Limits>('limits.json');

for (const c of limits.recommendationBlurred) {
  test(`X-03 ${c.position}번째 카드 (추가 ${c.unlockedBatches}회) 가림=${c.expected}`, () => {
    assert.equal(isRecommendationBlurred(c.position, c.unlockedBatches), c.expected);
  });
}
test('X-03 무료 10명, 토큰으로 5명씩 늘어난다', () => {
  assert.equal(visibleRecommendationCount(0), 10);
  assert.equal(visibleRecommendationCount(2), 20);
});
for (const c of limits.friendRequestCost) {
  test(`X-04 오늘 ${c.sentToday}번 보냈을 때 다음 신청 비용 ${c.expected}`, () => {
    assert.equal(friendRequestCost(c.sentToday), c.expected);
  });
}
for (const c of limits.aiUsage) {
  test(`X-07 AI 일 60건: 사용 ${c.usedToday}, 캐시=${c.cached}`, () => {
    assert.deepEqual(aiUsage(c.usedToday, { cached: c.cached }), { allowed: c.expectedAllowed, counts: c.expectedCounts });
  });
}
