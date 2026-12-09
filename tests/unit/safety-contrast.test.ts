import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { detectContact, chatSafetyDecision } from '../../src/core/chatSafety';
import { decideAutoAction, reportSeverity, transitionStatus, reporterRestriction, adminDecisionStatus } from '../../src/core/moderation';
import { blend, contrastRatio, leagueGradientCheck, meetsNonText, meetsText } from '../../src/core/contrast';
import type { AccountStatus } from '../../src/core/types';

test('X-09 전화번호 · 메신저 · 링크 · 이메일을 감지한다', () => {
  assert.deepEqual(detectContact('010-1234-5678').kinds, ['phone']);
  assert.deepEqual(detectContact('내 번호 01012345678 이야').kinds, ['phone']);
  assert.deepEqual(detectContact('090 1234 5678').kinds, ['phone']);
  assert.deepEqual(detectContact('line: abc').kinds, ['messenger']);
  assert.deepEqual(detectContact('카톡 아이디 naru_123').kinds, ['messenger']);
  assert.deepEqual(detectContact('인스타 @naru.official').kinds, ['messenger']);
  assert.deepEqual(detectContact('https://example.com/x').kinds, ['url']);
  assert.deepEqual(detectContact('www.naver.com 와봐').kinds, ['url']);
  assert.deepEqual(detectContact('mail me: a.b@example.co.kr').kinds.includes('email'), true);
});

test('X-09 우회 표기도 잡는다: 국제번호 · 전각 숫자 · 구분자 없는 카톡 ID', () => {
  assert.deepEqual(detectContact('+82 10-1234-5678').kinds, ['phone']);
  assert.deepEqual(detectContact('+81 90-1234-5678').kinds, ['phone']);
  assert.deepEqual(detectContact('０９０－１２３４－５６７８').kinds, ['phone']);
  assert.deepEqual(detectContact('카톡 abc123').kinds, ['messenger']);
  assert.deepEqual(detectContact('my site foo.xyz').kinds, ['url']);
});

test('X-09 일반 문장은 오탐하지 않는다', () => {
  for (const s of [
    '오늘 점심 뭐 먹었어?', '2026-12-09에 만나요', '3시 30분에 봐요', 'I like this line of the song',
    '今日はいい天気ですね', '카페에서 공부했어요', '100명 중 3등이에요', '12:30 도착', 'sounds ok.me too', '카톡 하자', 'ねえ、line で話そう',
  ]) assert.equal(detectContact(s).found, false, s);
});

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

// ── 대비 (Q-01) ──
type Palette = Record<string, string>;
const colors = JSON.parse(readFileSync(new URL('../cases/contrast.json', import.meta.url), 'utf8')) as { light: Palette; dark: Palette; shared: Palette };
const { light, dark, shared } = colors;

test('Q-01 대비 계산: 검정/흰색 21:1, 같은 색 1:1', () => {
  assert.equal(Math.round(contrastRatio(shared.black!, shared.white!)), 21);
  assert.equal(contrastRatio(shared.leagueFrom!, shared.leagueFrom!), 1);
});

test('Q-01 라이트 · 다크 글자 토큰은 paper · surface 위에서 4.5:1 이상', () => {
  for (const p of [light, dark]) {
    for (const bg of [p.paper!, p.surface!]) {
      for (const t of ['ink', 'inkMuted', 'successText', 'dangerText']) assert.equal(meetsText(p[t]!, bg), true, `${t} on ${bg}`);
    }
  }
});

test('Q-01 글자 아닌 요소(success · danger · flame · token)는 paper · surface · line 위에서 3:1 이상', () => {
  for (const p of [light, dark]) {
    for (const bg of [p.paper!, p.surface!, p.line!]) {
      for (const t of ['success', 'danger', 'flame', 'token']) assert.equal(meetsNonText(p[t]!, bg), true, `${t} on ${bg}`);
    }
  }
});

test('Q-01 accept 버튼 위 흰 아이콘은 3:1 이상 (3.27:1)', () => {
  assert.equal(meetsNonText(shared.white!, shared.accept!), true);
});

test('Q-01 리그 그라데이션 양 끝: 흰 큰 글자는 3:1, 작은 글자는 leaguePill(어두운 24%) 위에서 4.5:1', () => {
  const r = leagueGradientCheck(shared.leagueFrom!, shared.leagueTo!, shared.white!, shared.leaguePillBase!);
  assert.equal(r.largeTextOk, true, JSON.stringify(r));
  assert.equal(r.smallTextOnPillOk, true, JSON.stringify(r));
  assert.equal(blend(shared.black!, shared.white!, 0.5), shared.halfGray);
});

test('Q-01 대비가 모자라면 실패로 판정한다 (연한 회색 글자)', () => {
  assert.equal(meetsText(shared.lightGray!, shared.white!), false);
});
