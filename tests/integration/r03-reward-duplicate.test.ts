import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { admin, asUser, cleanup, connect, makeUser, rejects } from './helpers';

after(cleanup);

test('R-03 같은 보상 키를 동시에 2번 지급해도 ledger는 1행', async () => {
  const u = await makeUser();
  const target = randomUUID();
  const [a, b] = await Promise.all([connect(), connect()]);
  try {
    const q = `select public.grant_reward($1, 'token', 5, 'voice_eval', $2) as r`;
    const [ra, rb] = await Promise.all([a.query(q, [u.id, target]), b.query(q, [u.id, target])]);
    const outcomes = [ra.rows[0].r.outcome, rb.rows[0].r.outcome].sort();
    assert.deepEqual(outcomes, ['duplicate', 'granted']);
  } finally {
    await Promise.all([a.end(), b.end()]);
  }
  const n = await admin((c) => c.query(`select count(*)::int n from public.ledger where user_id = $1 and reason = 'voice_eval'`, [u.id]));
  assert.equal(n.rows[0].n, 1);
});

test('R-03 target_id가 NULL · 빈 값이면 거부 (UNIQUE가 뚫리지 않는다)', async () => {
  const u = await makeUser();
  await rejects(admin((c) => c.query(`select public.grant_reward($1, 'token', 5, 'voice_eval', null)`, [u.id])), /target_id/);
  await rejects(admin((c) => c.query(`select public.grant_reward($1, 'token', 5, 'voice_eval', '  ')`, [u.id])), /target_id/);
  await rejects(admin((c) => c.query(
    `insert into public.ledger (user_id, currency, amount, reason, target_id, kst_date) values ($1, 'token', 5, 'x', null, public.naru_kst_today())`, [u.id])), /null value|not-null/i);
  const n = await admin((c) => c.query(`select count(*)::int n from public.ledger where user_id = $1`, [u.id]));
  assert.equal(n.rows[0].n, 0);
});

test('R-03 ledger UNIQUE는 NULLS NOT DISTINCT 이고 target_id는 NOT NULL', async () => {
  const r = await admin((c) => c.query(`
    select (select is_nullable from information_schema.columns where table_schema='public' and table_name='ledger' and column_name='target_id') as nullable,
           (select pg_get_indexdef(indexrelid) from pg_index where indrelid='public.ledger'::regclass and indisunique and not indisprimary limit 1) as idx`));
  assert.equal(r.rows[0].nullable, 'NO');
  assert.match(r.rows[0].idx, /NULLS NOT DISTINCT/i);
});

test('R-03 클라이언트(authenticated)는 ledger에 직접 쓸 수 없다', async () => {
  const u = await makeUser();
  await rejects(asUser(u.id, (c) => c.query(
    `insert into public.ledger (user_id, currency, amount, reason, target_id, kst_date) values ($1, 'token', 999, 'cheat', 'x', public.naru_kst_today())`, [u.id])), /permission denied|row-level security/i);
});
