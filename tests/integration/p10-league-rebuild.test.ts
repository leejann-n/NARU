import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { admin, cleanup, makeUser, type TestUser } from './helpers';
import { buildLeagues } from '../../src/core/league';

// G-03: SQL naru_plan_leagues / naru_rebuild_leagues 가 TS buildLeagues 와 같은 편성을 내는지
// tests/cases/league.json 의 buildLeagues 케이스표로 확인한다 (TS 와 SQL 결과 자체도 직접 비교).
after(cleanup);

type LeagueCase = {
  name: string; size: number;
  participants: { id: string; cohort: 'minor' | 'adult'; xp: number }[];
  friends: [string, string][]; blocks: [string, string][];
  sameLeague: string[][]; separate: [string, string][];
  expectedSizes?: { adult?: number[]; minor?: number[] };
  hubLeagueSize?: number;
};
const cases = (JSON.parse(readFileSync(new URL('../cases/league.json', import.meta.url), 'utf8')) as { buildLeagues: LeagueCase[] }).buildLeagues;

/** 케이스의 이름(id)과 같은 문자열 순서를 갖는 실제 사용자 UUID 를 만든다 (tie-break 가 id 순서이므로). */
async function seed(c: LeagueCase): Promise<{ idOf: Map<string, string>; nameOf: Map<string, string>; users: TestUser[] }> {
  const names = c.participants.map((p) => p.id).sort((a, b) => a.localeCompare(b));
  const uuids: string[] = [];
  const users: TestUser[] = [];
  for (const p of c.participants) users.push(await makeUser({ cohort: p.cohort }));
  uuids.push(...users.map((u) => u.id).sort());
  // makeUser 는 무작위 id 라서 정렬된 id 순서에 맞춰 이름을 대응시킨다
  const idOf = new Map(names.map((n, i) => [n, uuids[i]!]));
  const nameOf = new Map([...idOf].map(([n, id]) => [id, n]));
  const byName = new Map(c.participants.map((p) => [p.id, p]));
  // 코호트가 다른 사용자가 이름에 배정되지 않게: 이름을 정렬한 뒤 cohort 가 맞는 사용자에게 다시 배정
  const pool = { minor: users.filter((_, i) => c.participants[i]!.cohort === 'minor').map((u) => u.id).sort(), adult: users.filter((_, i) => c.participants[i]!.cohort === 'adult').map((u) => u.id).sort() };
  idOf.clear(); nameOf.clear();
  for (const co of ['minor', 'adult'] as const) {
    const ns = names.filter((n) => byName.get(n)!.cohort === co);
    ns.forEach((n, i) => { idOf.set(n, pool[co][i]!); nameOf.set(pool[co][i]!, n); });
  }
  // 두 코호트가 섞인 케이스에서도 서로 간 순서가 같도록 전체 순서 보정은 필요 없다(그룹이 다르면 비교되지 않음).
  await admin(async (cl) => {
    for (const [a, b] of c.friends) {
      const [x, y] = [idOf.get(a)!, idOf.get(b)!];
      // 서로 다른 그룹의 친구 관계는 서비스에서는 archived 로 보관된다 (naru_recompute_cohorts)
      const same = byName.get(a)!.cohort === byName.get(b)!.cohort;
      await cl.query(`insert into public.friendships (user_a, user_b, status) values (least($1::uuid, $2::uuid), greatest($1::uuid, $2::uuid), $3)`, [x, y, same ? 'active' : 'archived']);
    }
    for (const [a, b] of c.blocks) await cl.query(`insert into public.blocks (blocker_id, blocked_id) values ($1, $2)`, [idOf.get(a), idOf.get(b)]);
    for (const p of c.participants) {
      if (p.xp !== 0) await cl.query(`insert into public.ledger (user_id, currency, amount, reason, target_id, kst_date) values ($1, 'xp', $2, 'test_seed', $3, public.naru_week_start() - 7)`, [idOf.get(p.id), p.xp, randomUUID()]);
    }
  });
  return { idOf, nameOf, users };
}

async function plan(size: number, ids: string[]): Promise<{ cohort: string; league_no: number; user_id: string }[]> {
  return admin(async (cl) => (await cl.query(`select * from public.naru_plan_leagues($1, $2::uuid[])`, [size, ids])).rows);
}

for (const c of cases) {
  test(`G-03 SQL 리그 편성 = 케이스표: ${c.name}`, async () => {
    const { idOf, nameOf } = await seed(c);
    const rows = await plan(c.size, [...idOf.values()]);
    const key = (r: { cohort: string; league_no: number }) => `${r.cohort}/${r.league_no}`;
    const groups = new Map<string, string[]>();
    for (const r of rows) groups.set(key(r), [...(groups.get(key(r)) ?? []), nameOf.get(r.user_id)!]);
    const leagueOf = (n: string) => [...groups].find(([, m]) => m.includes(n))?.[0];

    assert.equal(rows.length, c.participants.length);
    assert.equal(new Set(rows.map((r) => r.user_id)).size, c.participants.length);
    assert.ok([...groups.values()].every((m) => m.length <= c.size));
    for (const g of c.sameLeague) assert.equal(new Set(g.map(leagueOf)).size, 1, g.join(','));
    for (const [a, b] of c.separate) assert.notEqual(leagueOf(a), leagueOf(b), `${a} / ${b}`);
    for (const co of ['adult', 'minor'] as const) {
      const want = c.expectedSizes?.[co];
      if (want) assert.deepEqual([...groups].filter(([k]) => k.startsWith(co)).map(([, m]) => m.length).sort((x, y) => y - x), want);
    }
    if (c.hubLeagueSize) assert.equal(groups.get(leagueOf('hub')!)!.length, c.hubLeagueSize);

    // TS buildLeagues 와 구성원 분할이 완전히 같다
    const friendMap = new Map<string, Set<string>>(c.participants.map((p) => [p.id, new Set<string>()]));
    for (const [a, b] of c.friends) { friendMap.get(a)!.add(b); friendMap.get(b)!.add(a); }
    const blockSet = new Set(c.blocks.map(([a, b]) => `${a}>${b}`));
    const ts = buildLeagues(c.participants.map((p) => ({ ...p, friends: friendMap.get(p.id)! })), c.size, { isBlocked: (a, b) => blockSet.has(`${a}>${b}`) });
    const canon = (ls: string[][]) => ls.map((m) => [...m].sort().join(',')).sort();
    assert.deepEqual(canon([...groups.values()]), canon(ts.map((l) => l.memberIds)));
  });
}

test('G-03 숨김 · 비활성 · 데모 계정은 편성에서 빠진다', async () => {
  const ok = await makeUser();
  const hidden = await makeUser();
  const suspended = await makeUser({ status: 'suspended' });
  const demo = await makeUser({ isDemo: true });
  await admin((cl) => cl.query(`update public.profiles set hide_from_league = true where id = $1`, [hidden.id]));
  const rows = await plan(30, [ok.id, hidden.id, suspended.id, demo.id]);
  assert.deepEqual(rows.map((r) => r.user_id), [ok.id]);
});

test('G-03 naru_rebuild_leagues: 친구는 같은 리그, 차단은 다른 리그, 이번 주 이미 배정된 사람은 건너뜀', async () => {
  const [a, b, c, d] = [await makeUser(), await makeUser(), await makeUser(), await makeUser()] as [TestUser, TestUser, TestUser, TestUser];
  await admin(async (cl) => {
    await cl.query(`insert into public.friendships (user_a, user_b) values (least($1::uuid, $2::uuid), greatest($1::uuid, $2::uuid))`, [a.id, b.id]);
    await cl.query(`insert into public.blocks (blocker_id, blocked_id) values ($1, $2)`, [c.id, a.id]);
    await cl.query('begin');
    try {
      // d 는 이미 이번 주 리그에 있다
      const lg = await cl.query(`insert into public.leagues (week_start, cohort) values (public.naru_week_start(), 'adult') returning id`);
      await cl.query(`insert into public.league_members (league_id, user_id, week_start) values ($1, $2, public.naru_week_start())`, [lg.rows[0].id, d.id]);
      const made = await cl.query(`select public.naru_rebuild_leagues() as n`);
      assert.ok(made.rows[0].n >= 1);
      const m = await cl.query(`select user_id, league_id from public.league_members where user_id = any($1)`, [[a.id, b.id, c.id, d.id]]);
      const lgOf = new Map(m.rows.map((r) => [r.user_id as string, r.league_id as string]));
      assert.equal(lgOf.get(a.id), lgOf.get(b.id));
      assert.notEqual(lgOf.get(a.id), lgOf.get(c.id));
      assert.equal(lgOf.get(d.id), lg.rows[0].id);
      const dup = await cl.query(`select count(*)::int n from public.league_members where user_id = $1`, [d.id]);
      assert.equal(dup.rows[0].n, 1);
    } finally {
      await cl.query('rollback');
    }
  });
});
