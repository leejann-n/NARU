import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { detectContact, chatSafetyDecision } from '../../src/core/chatSafety';
import { decideAutoAction, reportSeverity, transitionStatus, reporterRestriction, adminDecisionStatus } from '../../src/core/moderation';
import type { AccountStatus } from '../../src/core/types';

type ChatTable = { catch: { text: string; kinds: string[]; note?: string }[]; clean: string[] };
const chat = JSON.parse(readFileSync(new URL('../cases/chat-safety.json', import.meta.url), 'utf8')) as ChatTable;

for (const c of chat.catch) {
  test(`X-09 감지: ${c.text}${c.note ? ` (${c.note})` : ''}`, () => {
    assert.deepEqual(detectContact(c.text).kinds, c.kinds);
  });
}
for (const text of chat.clean) {
  test(`X-09 일상 문장은 오탐하지 않는다: ${text}`, () => {
    assert.deepEqual(detectContact(text), { found: false, kinds: [] });
  });
}

test('X-09 · C6 성인은 경고, 미성년은 차단', () => {
  assert.deepEqual(chatSafetyDecision('010-1234-5678', 'adult'), { action: 'warn', kinds: ['phone'] });
  assert.deepEqual(chatSafetyDecision('010-1234-5678', 'minor'), { action: 'block', kinds: ['phone'] });
  assert.deepEqual(chatSafetyDecision('안녕하세요', 'minor'), { action: 'allow', kinds: [] });
});

test('S-01 신고 사유 9종의 등급', () => {
  assert.equal(reportSeverity('illegal_filming'), 'critical');
  assert.equal(reportSeverity('sex_solicitation'), 'critical');
  assert.equal(reportSeverity('minor_sexual'), 'critical');
  assert.equal(reportSeverity('sexual_harassment'), 'high');
  assert.equal(reportSeverity('spam'), 'low');
});

type ModCase = {
  name: string; current: AccountStatus;
  reports: { reporter: string; reason: never; at: string }[];
  expected: object;
};
const mod = JSON.parse(readFileSync(new URL('../cases/moderation.json', import.meta.url), 'utf8')) as { now: string; cases: ModCase[] };
for (const c of mod.cases) {
  test(`S-06 자동 조치: ${c.name}`, () => {
    const reports = c.reports.map((r) => ({ reporterId: r.reporter, reason: r.reason, createdAt: new Date(r.at) }));
    assert.deepEqual(decideAutoAction(reports, c.current, new Date(mod.now)), c.expected);
  });
}

test('S-07 계정 상태 전이: active → restricted → suspended → banned, 영구 정지는 되돌릴 수 없다', () => {
  assert.equal(transitionStatus('active', 'restrict'), 'restricted');
  assert.equal(transitionStatus('restricted', 'suspend'), 'suspended');
  assert.equal(transitionStatus('active', 'suspend'), 'suspended');
  assert.equal(transitionStatus('suspended', 'ban'), 'banned');
  assert.equal(transitionStatus('suspended', 'suspension_expired'), 'active');
  assert.equal(transitionStatus('restricted', 'dismiss'), 'active');
  assert.equal(transitionStatus('banned', 'dismiss'), 'banned');
  assert.equal(transitionStatus('banned', 'suspension_expired'), 'banned');
  assert.equal(transitionStatus('suspended', 'restrict'), 'suspended'); // 낮아지지 않음
});

test('S-07 관리자 결정의 효과: 7일/30일 정지, 영구 정지, 기각', () => {
  assert.deepEqual(adminDecisionStatus('suspend_7d'), { status: 'suspended', days: 7 });
  assert.deepEqual(adminDecisionStatus('suspend_30d'), { status: 'suspended', days: 30 });
  assert.deepEqual(adminDecisionStatus('ban'), { status: 'banned', days: null });
  assert.deepEqual(adminDecisionStatus('dismiss'), { status: 'active', days: null });
  assert.deepEqual(adminDecisionStatus('warn'), { status: null, days: null }); // 경고는 상태를 바꾸지 않는다
});

test('S-01 허위 신고 확정 3회면 신고 기능 30일 제한 (M4)', () => {
  assert.equal(reporterRestriction(2), null);
  assert.deepEqual(reporterRestriction(3), { days: 30 });
});
