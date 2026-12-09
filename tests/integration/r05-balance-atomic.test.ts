import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { admin, asAnon, asUser, cleanup, give, makeUser, rejects } from './helpers';

after(cleanup);

const snapshot = (id: string) => admin(async (c) => {
  const l = await c.query(`select count(*)::int n, coalesce(sum(amount),0)::int s from public.ledger where user_id = $1 and currency = 'token'`, [id]);
  const u = await c.query(`select count(*)::int n from public.recommendation_unlocks where user_id = $1`, [id]);
  return { ledgerRows: l.rows[0].n, balance: l.rows[0].s, unlocks: u.rows[0].n };
});

test('R-05 잔액 3에서 추천 더 보기(−5) → 예외, 아무것도 바뀌지 않는다', async () => {
  const u = await makeUser();
  await give(u.id, 'token', 3);
  const before = await snapshot(u.id);
  await rejects(asUser(u.id, (c) => c.query(`select * from public.unlock_more_recommendations()`)), /naru:insufficient_tokens/);
  assert.deepEqual(await snapshot(u.id), before);
});

test('R-05 잔액 5이면 성공하고 잔액 0 · 해제 1건 · 차감 target_id = unlock id', async () => {
  const u = await makeUser();
  await give(u.id, 'token', 5);
  await asUser(u.id, (c) => c.query(`select * from public.unlock_more_recommendations()`));
  const s = await snapshot(u.id);
  assert.equal(s.balance, 0);
  assert.equal(s.unlocks, 1);
  const r = await admin((c) => c.query(`select l.target_id = ru.id::text as same from public.ledger l join public.recommendation_unlocks ru on ru.user_id = l.user_id where l.user_id = $1 and l.amount < 0`, [u.id]));
  assert.equal(r.rows[0].same, true);
});

test('R-05 잔액은 음수가 될 수 없다 (체크: 차감은 잔액 이내)', async () => {
  const u = await makeUser();
  await rejects(admin((c) => c.query(`select public.grant_reward($1, 'token', -1, 'test_cost', 'x1')`, [u.id])).then((r) => {
    if (r.rows[0].grant_reward.outcome === 'insufficient') throw new Error('naru:insufficient_tokens');
  }), /naru:insufficient_tokens/);
  assert.equal((await snapshot(u.id)).balance, 0);
});

test('R-05 authenticated · anon 은 grant_reward 를 호출할 수 없다 (권한 오류)', async () => {
  const u = await makeUser();
  await rejects(asUser(u.id, (c) => c.query(`select public.grant_reward($1, 'token', 50, 'cheat', 'z')`, [u.id])), /permission denied/i);
  await rejects(asAnon((c) => c.query(`select public.grant_reward($1, 'token', 50, 'cheat', 'z')`, [u.id])), /permission denied/i);
  assert.equal((await snapshot(u.id)).ledgerRows, 0);
});
