import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildBoard, buildLeagues, countryTotals, isLeagueWeekBoundary, leagueDaysLeft, rankWithTies, weekOf } from '../../src/core/league';
import { filterCandidates, rankCandidates, type MatchCandidate, type MatchSeeker } from '../../src/core/matching';

const read = <T>(f: string) => JSON.parse(readFileSync(new URL(`../cases/${f}`, import.meta.url), 'utf8')) as T;

for (const c of read<{ rank: { name: string; xp: number[]; expectedRanks: number[] }[] }>('league.json').rank) {
  test(`G-04 동점 순위: ${c.name}`, () => {
    const ranked = rankWithTies(c.xp.map((xp, i) => ({ id: `u${i}`, xp })));
    assert.deepEqual(ranked.map((r) => r.rank), c.expectedRanks);
  });
}
for (const c of read<{ countryTotals: { name: string; entries: never[]; expected: object }[] }>('league.json').countryTotals) {
  test(`G-06 국가 합계: ${c.name}`, () => {
    assert.deepEqual(countryTotals(c.entries), c.expected);
  });
}

test('G-03 일요일 23:59:59와 월요일 00:00은 다른 주', () => {
  const sun = new Date('2026-12-06T23:59:59+09:00');
  const mon = new Date('2026-12-07T00:00:00+09:00');
  assert.notEqual(weekOf(sun), weekOf(mon));
  assert.equal(weekOf(mon), '2026-12-07');
  assert.equal(isLeagueWeekBoundary(mon), true);
  assert.equal(isLeagueWeekBoundary(new Date('2026-12-07T00:00:01+09:00')), false);
});

const person = (id: string, cohort: 'minor' | 'adult', xp: number, friends: string[] = []) => ({ id, cohort, xp, friends: new Set(friends) });

test('G-01 리그는 30명 단위로 짜고, 같은 그룹끼리만 묶는다', () => {
  const ps = [
    ...Array.from({ length: 65 }, (_, i) => person(`a${i}`, 'adult', i)),
    ...Array.from({ length: 10 }, (_, i) => person(`m${i}`, 'minor', i)),
  ];
  const leagues = buildLeagues(ps);
  assert.deepEqual(leagues.filter((l) => l.cohort === 'adult').map((l) => l.memberIds.length), [30, 30, 5]);
  assert.deepEqual(leagues.filter((l) => l.cohort === 'minor').map((l) => l.memberIds.length), [10]);
  const all = leagues.flatMap((l) => l.memberIds);
  assert.equal(new Set(all).size, 75); // 한 사람은 한 리그에만
});

test('G-01 친구를 먼저 같은 리그에 넣고, 나머지는 비슷한 XP로 채운다', () => {
  const ps = [
    person('me', 'adult', 600, ['far-friend']),
    person('far-friend', 'adult', 5),
    ...Array.from({ length: 40 }, (_, i) => person(`p${i}`, 'adult', 495 + i % 40)),
  ];
  const league = buildLeagues(ps).find((l) => l.memberIds.includes('me'))!;
  assert.equal(league.memberIds.includes('far-friend'), true);
  assert.equal(league.memberIds.length, 30);
});

test('S-09 G-01 다른 그룹의 친구는 같은 리그에 넣지 않는다', () => {
  const ps = [person('a', 'adult', 10, ['m']), person('m', 'minor', 10, ['a'])];
  const leagues = buildLeagues(ps);
  assert.equal(leagues.length, 2);
  assert.ok(leagues.every((l) => l.memberIds.length === 1));
});

test('G-07 리그 편성에서 비표시 · 정지 계정은 빠지고, 차단한 친구는 먼저 넣지 않는다', () => {
  const ps = [
    { ...person('seed', 'adult', 100, ['blocked', 'ok']) },
    person('blocked', 'adult', 1),
    person('ok', 'adult', 2),
    { ...person('hid', 'adult', 100), hidden: true },
    { ...person('sus', 'adult', 100), status: 'suspended' as const },
  ];
  const leagues = buildLeagues(ps, 2, { isBlocked: (a, b) => a === 'seed' && b === 'blocked' });
  const all = leagues.flatMap((l) => l.memberIds);
  assert.equal(all.includes('hid') || all.includes('sus'), false);
  assert.deepEqual(leagues[0]!.memberIds, ['seed', 'ok']);
});

type LeagueCase = {
  name: string; size: number;
  participants: { id: string; cohort: 'minor' | 'adult'; xp: number }[];
  friends: [string, string][]; blocks: [string, string][];
  sameLeague: string[][]; separate: [string, string][];
  expectedSizes?: { adult?: number[]; minor?: number[] };
  hubLeagueSize?: number;
};
for (const c of read<{ buildLeagues: LeagueCase[] }>('league.json').buildLeagues) {
  test(`G-01 리그 편성: ${c.name}`, () => {
    const friendMap = new Map<string, Set<string>>(c.participants.map((p) => [p.id, new Set<string>()]));
    for (const [a, b] of c.friends) { friendMap.get(a)!.add(b); friendMap.get(b)!.add(a); }
    const blockSet = new Set(c.blocks.map(([a, b]) => `${a}>${b}`));
    const leagues = buildLeagues(
      c.participants.map((p) => ({ ...p, friends: friendMap.get(p.id)! })),
      c.size,
      { isBlocked: (a, b) => blockSet.has(`${a}>${b}`) },
    );
    const leagueOf = (id: string) => leagues.findIndex((l) => l.memberIds.includes(id));
    // 한 사람은 정확히 한 리그, 정원 초과 없음
    assert.equal(leagues.flatMap((l) => l.memberIds).length, c.participants.length);
    assert.ok(leagues.every((l) => l.memberIds.length <= c.size));
    for (const group of c.sameLeague) assert.equal(new Set(group.map(leagueOf)).size, 1, group.join(','));
    for (const [a, b] of c.separate) assert.notEqual(leagueOf(a), leagueOf(b), `${a} / ${b}`);
    for (const cohort of ['adult', 'minor'] as const) {
      const want = c.expectedSizes?.[cohort];
      if (want) assert.deepEqual(leagues.filter((l) => l.cohort === cohort).map((l) => l.memberIds.length).sort((x, y) => y - x), want);
    }
    if (c.hubLeagueSize) assert.equal(leagues[leagueOf('hub')]!.memberIds.length, c.hubLeagueSize);
  });
}

// ── matching ──
const me: MatchSeeker = { id: 'me', nativeLanguage: 'ko', learningLanguage: 'ja', cohort: 'adult', status: 'active', interests: ['cafe', 'game', 'anime'] };
const cand = (id: string, o: Partial<MatchCandidate> = {}): MatchCandidate => ({
  id, nativeLanguage: 'ja', learningLanguage: 'ko', cohort: 'adult', status: 'active', interests: [], activeDays7d: 0, rp: 0, relation: 'none', ...o,
});
const open = { isBlocked: () => false };

test('X-01 추천 후보: 언어 짝이 맞고 같은 그룹, 차단 아님, 이미 친구/대기 아님', () => {
  const list = [
    cand('ok'),
    cand('same-lang', { nativeLanguage: 'ko', learningLanguage: 'ja' }),
    cand('minor', { cohort: 'minor' }),
    cand('blocked'),
    cand('friend', { relation: 'friend' }),
    cand('pending', { relation: 'pending' }),
    cand('suspended', { status: 'suspended' }),
  ];
  const ctx = { isBlocked: (a: string, b: string) => a === 'blocked' || b === 'blocked' };
  assert.deepEqual(filterCandidates(me, list, ctx).map((c) => c.id), ['ok']);
});

test('X-02 정렬: 공통 관심사 수 → 최근 7일 활동 → RP, 이유에 공통 관심사가 담긴다', () => {
  const ranked = rankCandidates(me, [
    cand('low', { interests: ['cafe'], activeDays7d: 7, rp: 99 }),
    cand('rp', { interests: ['cafe', 'game'], activeDays7d: 3, rp: 50 }),
    cand('act', { interests: ['cafe', 'game'], activeDays7d: 5, rp: 1 }),
    cand('top', { interests: ['cafe', 'game', 'anime'] }),
  ], open);
  assert.deepEqual(ranked.map((r) => r.id), ['top', 'act', 'rp', 'low']);
  assert.deepEqual(ranked[0]!.commonInterests, ['cafe', 'game', 'anime']);
});

test('A-03 X-02 추천 입력 타입에 나이 · 성별 · 외모 필드가 없다 (컴파일 타임 검사)', () => {
  // @ts-expect-error — age 필드는 MatchCandidate에 존재하지 않는다
  const withAge: MatchCandidate = { ...cand('x'), age: 20 };
  // @ts-expect-error — gender 필드는 존재하지 않는다
  const withGender: MatchCandidate = { ...cand('x'), gender: 'f' };
  // @ts-expect-error — appearance 필드는 존재하지 않는다
  const withLooks: MatchCandidate = { ...cand('x'), appearance: 5 };
  assert.ok(withAge && withGender && withLooks); // 런타임엔 그냥 객체; 위 세 줄은 tsc가 검사한다
});

// ── P10: 남은 일수 · 보드 ─────────────────────────────────

test('G-03 남은 일수: 월요일 00:00 KST에 7일, 일요일 밤에는 1일', () => {
  assert.equal(leagueDaysLeft(new Date('2026-12-07T00:00:00+09:00')), 7);   // 월
  assert.equal(leagueDaysLeft(new Date('2026-12-10T12:00:00+09:00')), 4);   // 목
  assert.equal(leagueDaysLeft(new Date('2026-12-13T23:59:59+09:00')), 1);   // 일
});

test('G-04 · G-07 보드: 동점 같은 순위, 비표시는 목록에서 빠지고 본인에게만 "나만 보임"', () => {
  const rows = [
    { id: 'a', xp: 50 }, { id: 'b', xp: 50 }, { id: 'me', xp: 30, hidden: true }, { id: 'c', xp: 10 }, { id: 'h', xp: 99, hidden: true },
  ];
  const mine = buildBoard(rows, 'me');
  assert.deepEqual(mine.rows.map((r) => [r.id, r.rank]), [['a', 1], ['b', 1], ['me', 3], ['c', 4]]);
  assert.equal(mine.me?.onlyMe, true);
  const other = buildBoard(rows, 'a');
  assert.deepEqual(other.rows.map((r) => r.id), ['a', 'b', 'c']);
  assert.equal(other.me?.onlyMe, false);
});

test('G-05 통합: 상위 100만 보이고 내가 밖이면 내 행을 따로 돌려 준다', () => {
  const rows = Array.from({ length: 120 }, (_, i) => ({ id: `u${i}`, xp: 1000 - i }));
  const b = buildBoard(rows, 'u110', 100);
  assert.equal(b.rows.length, 100);
  assert.equal(b.me?.rank, 111);
  assert.equal(b.rows.some((r) => r.id === 'u110'), false);
});

test('G-01 1위까지 남은 점수', () => {
  const b = buildBoard([{ id: 'a', xp: 200 }, { id: 'me', xp: 48 }], 'me');
  assert.equal(b.me?.rank, 2);
  assert.equal(b.gapToFirst, 152);
});
