import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { becameAdult, cohortOf, isBelowMinSignupAge } from '../../src/core/cohort';
import { canInteract, isActionBlockedByStatus } from '../../src/core/interact';
import type { AccountStatus, Cohort } from '../../src/core/types';

const at = (s: string) => new Date(`${s}+09:00`);

test('A-02 만 14세 생일 전날은 가입 불가, 당일은 가능', () => {
  assert.equal(isBelowMinSignupAge('2012-12-10', at('2026-12-09T23:59:59')), true);
  assert.equal(isBelowMinSignupAge('2012-12-10', at('2026-12-10T00:00:00')), false);
});

test('A-08 KR은 만 19세 생일에 성인, 전날은 미성년', () => {
  assert.equal(cohortOf('2007-12-10', 'KR', at('2026-12-09T12:00:00')), 'minor');
  assert.equal(cohortOf('2007-12-10', 'KR', at('2026-12-10T00:00:00')), 'adult');
});

test('A-08 JP는 만 18세 생일에 성인 (같은 생일이라도 KR과 다름)', () => {
  assert.equal(cohortOf('2008-12-10', 'JP', at('2026-12-09T12:00:00')), 'minor');
  assert.equal(cohortOf('2008-12-10', 'JP', at('2026-12-10T00:00:00')), 'adult');
  assert.equal(cohortOf('2008-12-10', 'KR', at('2026-12-10T00:00:00')), 'minor');
});

test('A-08 성인 전환 감지: 어제 미성년 → 오늘 성인일 때만 true', () => {
  const b = '2007-12-10';
  assert.equal(becameAdult(b, 'KR', at('2026-12-09T12:00:00'), at('2026-12-10T00:00:01')), true);
  assert.equal(becameAdult(b, 'KR', at('2026-12-10T01:00:00'), at('2026-12-11T01:00:00')), false);
  assert.equal(becameAdult(b, 'KR', at('2026-12-08T12:00:00'), at('2026-12-09T12:00:00')), false);
});

type Case = { name: string; a: { id: string; cohort: Cohort; status: AccountStatus }; b: { id: string; cohort: Cohort; status: AccountStatus }; blocks: [string, string][]; expected: boolean };
const table = JSON.parse(readFileSync(new URL('../cases/interact.json', import.meta.url), 'utf8')) as { cases: Case[] };

for (const c of table.cases) {
  test(`S-09 canInteract: ${c.name}`, () => {
    const blockedSet = new Set(c.blocks.map(([x, y]) => `${x}>${y}`));
    const ctx = { isBlocked: (x: string, y: string) => blockedSet.has(`${x}>${y}`) };
    assert.equal(canInteract(c.a, c.b, ctx), c.expected);
  });
}

test('S-07 restricted는 메시지 · 친구 신청 · 녹음 공개 · 평가가 막히고, active는 안 막힌다', () => {
  for (const action of ['message', 'friend_request', 'recording_publish', 'evaluation'] as const) {
    assert.equal(isActionBlockedByStatus('restricted', action), true);
    assert.equal(isActionBlockedByStatus('active', action), false);
  }
  assert.equal(isActionBlockedByStatus('suspended', 'message'), true);
  assert.equal(isActionBlockedByStatus('banned', 'message'), true);
});
