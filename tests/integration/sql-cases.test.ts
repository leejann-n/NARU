import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { admin, cleanup, give, makeUser } from './helpers';

// tests/cases/*.json 을 SQL 함수로도 돌린다 — TS 단위 테스트와 같은 표, 같은 기대값.
const read = <T>(f: string) => JSON.parse(readFileSync(new URL(`../cases/${f}`, import.meta.url), 'utf8')) as T;
after(cleanup);

type InteractCase = { name: string; a: { cohort: string; status: string }; b: { cohort: string; status: string }; blocks: [string, string][]; expected: boolean };
for (const c of read<{ cases: InteractCase[] }>('interact.json').cases) {
  test(`SQL interact.json: ${c.name}`, async () => {
    const a = await makeUser({ cohort: c.a.cohort as 'adult', status: c.a.status as 'active' });
    const b = await makeUser({ cohort: c.b.cohort as 'adult', status: c.b.status as 'active' });
    const third = await makeUser();
    const map: Record<string, string> = { a: a.id, b: b.id, c: third.id };
    await admin(async (cl) => {
      for (const [x, y] of c.blocks) await cl.query(`insert into public.blocks (blocker_id, blocked_id) values ($1, $2)`, [map[x], map[y]]);
      const r = await cl.query(`select public.naru_can_interact($1, $2) as v`, [a.id, b.id]);
      assert.equal(r.rows[0].v, c.expected);
    });
  });
}

type GrantCase = { name: string; currency: string; amount: number; status: string; earnedToday: number; balance: number; duplicate: boolean; expected: { outcome: string; applied: number } };
for (const c of read<{ cases: GrantCase[] }>('reward.json').cases) {
  test(`SQL reward.json: ${c.name}`, async () => {
    const u = await makeUser({ status: c.status as 'active' });
    const cur = c.currency as 'token';
    if (c.balance > 0) await give(u.id, cur, c.balance, 'seed_balance', -1);
    // 오늘 이미 번 양(상한 계산용). 잔액에는 포함되므로 별도 행으로 맞춘다.
    if (c.earnedToday > 0 && cur === 'token') await give(u.id, 'token', c.earnedToday, 'seed_earned');
    const target = randomUUID();
    if (c.duplicate) await admin((cl) => cl.query(`select public.grant_reward($1, $2, 1, 'case_reason', $3)`, [u.id, cur, target]));
    const r = await admin((cl) => cl.query(`select public.grant_reward($1, $2, $3, 'case_reason', $4) as r`, [u.id, cur, c.amount, target]));
    assert.deepEqual({ outcome: r.rows[0].r.outcome, applied: r.rows[0].r.applied }, c.expected);
  });
}

type Limits = {
  recommendationBlurred: { position: number; unlockedBatches: number; expected: boolean }[];
  friendRequestCost: { sentToday: number; expected: number }[];
};
const limits = read<Limits>('limits.json');
for (const c of limits.recommendationBlurred) {
  test(`SQL limits.json blurred: position ${c.position} batches ${c.unlockedBatches}`, async () => {
    const r = await admin((cl) => cl.query(`select public.naru_recommendation_blurred($1, $2) as v`, [c.position, c.unlockedBatches]));
    assert.equal(r.rows[0].v, c.expected);
  });
}
for (const c of limits.friendRequestCost) {
  test(`SQL limits.json friendRequestCost: sent ${c.sentToday}`, async () => {
    const r = await admin((cl) => cl.query(`select public.naru_friend_request_cost($1) as v`, [c.sentToday]));
    assert.equal(r.rows[0].v, c.expected);
  });
}

type Rank = { name: string; xp: number[]; expectedRanks: number[] };
for (const c of read<{ rank: Rank[] }>('league.json').rank) {
  test(`SQL league.json rank: ${c.name}`, async () => {
    const r = await admin((cl) => cl.query(`select array_agg(rk order by ord) as ranks from public.naru_rank_xp($1::int[])`, [c.xp]));
    assert.deepEqual(r.rows[0].ranks, c.expectedRanks);
  });
}

type CountryCase = { name: string; entries: { country: 'KR' | 'JP'; xp: number; isDemo: boolean; hidden: boolean }[]; expected: Record<string, number> };
for (const c of read<{ countryTotals: CountryCase[] }>('league.json').countryTotals) {
  test(`SQL league.json country_totals_v: ${c.name}`, async () => {
    const weekStart = (await admin((cl) => cl.query(`select public.naru_week_start() as w`))).rows[0].w;
    const baseline = await admin((cl) => cl.query(`select country, total from public.country_totals_v where week_start = $1`, [weekStart]));
    const base: Record<string, number> = { kr: 0, jp: 0 };
    for (const r of baseline.rows) base[String(r.country).toLowerCase()] = Number(r.total);
    for (const e of c.entries) {
      const u = await makeUser({ country: e.country, isDemo: e.isDemo });
      await admin(async (cl) => {
        await cl.query(`update public.profiles set hide_from_league = $2 where id = $1`, [u.id, e.hidden]);
        await cl.query(`insert into public.ledger (user_id, currency, amount, reason, target_id, kst_date) values ($1, 'xp', $2, 'case_xp', 'x', public.naru_kst_today())`, [u.id, e.xp]);
      });
    }
    const after = await admin((cl) => cl.query(`select country, total from public.country_totals_v where week_start = $1`, [weekStart]));
    const now: Record<string, number> = { kr: 0, jp: 0 };
    for (const r of after.rows) now[String(r.country).toLowerCase()] = Number(r.total);
    assert.equal(now.kr - base.kr, c.expected.KR);
    assert.equal(now.jp - base.jp, c.expected.JP);
  });
}

type ModCase = { name: string; current: string; reports: { reporter: string; reason: string; at: string }[]; expected: { status: string; hideContent: boolean; autoBlock: string[] } };
const mod = read<{ now: string; cases: ModCase[] }>('moderation.json');
for (const c of mod.cases) {
  test(`SQL moderation.json: ${c.name}`, async () => {
    const target = await makeUser({ status: c.current as 'active' });
    const reporters: Record<string, string> = {};
    for (const r of c.reports) reporters[r.reporter] ??= (await makeUser()).id;
    const rec = randomUUID();
    await admin(async (cl) => {
      await cl.query(
        `insert into public.recordings (id, owner_id, cohort, source, source_id, language, audio_path, duration_ms, visibility, status)
         values ($1, $2, 'adult', 'daily', 'seed', 'ko', $3, 3000, 'all_learners', 'pending')`, [rec, target.id, `${target.id}/${rec}.m4a`]);
      for (const r of c.reports) {
        await cl.query(
          `insert into public.reports (reporter_id, target_type, target_id, target_user_id, reason, severity, detail, status, created_at)
           values ($1, 'recording', $2, $3, $4, public.naru_report_severity($4), '', 'open', $5)`, [reporters[r.reporter], rec, target.id, r.reason, r.at]);
      }
      await cl.query(`select public.naru_apply_report_actions($1, $2::timestamptz)`, [target.id, mod.now]);
      const s = await cl.query(
        `select (select status from public.profiles where id = $1) st, (select status = 'hidden' from public.recordings where id = $2) hidden`, [target.id, rec]);
      assert.equal(s.rows[0].st, c.expected.status);
      assert.equal(s.rows[0].hidden, c.expected.hideContent);
      const blocked = await cl.query(`select blocker_id from public.blocks where blocked_id = $1`, [target.id]);
      assert.deepEqual(blocked.rows.map((r) => r.blocker_id).sort(), c.expected.autoBlock.map((k) => reporters[k]).sort());
    });
  });
}

// X-09: 연락처 감지 — TS detectContact와 같은 표(chat-safety.json)를 SQL naru_contact_kinds로도 돌린다.
type ChatCases = { catch: { text: string; kinds: string[] }[]; clean: string[] };
const chat = read<ChatCases>('chat-safety.json');
for (const c of chat.catch) {
  test(`SQL chat-safety.json catch: ${c.text}`, async () => {
    const r = await admin((cl) => cl.query(`select public.naru_contact_kinds($1) as v`, [c.text]));
    assert.deepEqual(r.rows[0].v, c.kinds);
  });
}
for (const text of chat.clean) {
  test(`SQL chat-safety.json clean: ${text}`, async () => {
    const r = await admin((cl) => cl.query(`select public.naru_contact_kinds($1) as v`, [text]));
    assert.deepEqual(r.rows[0].v, []);
  });
}
test('SQL chat_safety_decision: 성인은 warn · 미성년은 block · 평범한 말은 allow', async () => {
  const r = await admin((cl) => cl.query(`select public.naru_chat_safety('010-1234-5678', 'adult') a, public.naru_chat_safety('010-1234-5678', 'minor') m, public.naru_chat_safety('안녕하세요', 'minor') ok`));
  assert.deepEqual(r.rows[0], { a: 'warn', m: 'block', ok: 'allow' });
});
