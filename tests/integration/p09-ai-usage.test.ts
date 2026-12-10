import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { AI_DAILY_LIMIT } from '../../src/core/constants';
import { admin, asUser, cleanup, makeUser, rejects } from './helpers';

// P09 (AI4 · X-09): AI 일 60건은 서버가 센다. Edge Function(service_role)만 부를 수 있다.
after(cleanup);

test('constants.ts의 AI 일 한도와 SQL이 같은 값', async () => {
  const r = await admin((c) => c.query(`select public.naru_const_ai_daily_limit() v`));
  assert.equal(r.rows[0].v, AI_DAILY_LIMIT);
});

test('새 AI 호출은 60건까지만 허용되고 61번째는 거부', async () => {
  const u = await makeUser();
  await admin(async (c) => {
    for (let i = 0; i < AI_DAILY_LIMIT; i++) {
      const r = await c.query(`select public.naru_ai_reserve($1, false) ok`, [u.id]);
      assert.equal(r.rows[0].ok, true, `#${i + 1}`);
    }
    const over = await c.query(`select public.naru_ai_reserve($1, false) ok`, [u.id]);
    assert.equal(over.rows[0].ok, false);
    const n = await c.query(`select count from public.ai_usage where user_id = $1`, [u.id]);
    assert.equal(n.rows[0].count, AI_DAILY_LIMIT);
  });
});

test('캐시된 번역을 다시 보는 것은 세지 않고, 한도가 차도 허용', async () => {
  const u = await makeUser();
  await admin(async (c) => {
    await c.query(`insert into public.ai_usage (user_id, kst_date, count) values ($1, public.naru_kst_today(), $2)`, [u.id, AI_DAILY_LIMIT]);
    const r = await c.query(`select public.naru_ai_reserve($1, true) ok`, [u.id]);
    assert.equal(r.rows[0].ok, true);
    const n = await c.query(`select count from public.ai_usage where user_id = $1`, [u.id]);
    assert.equal(n.rows[0].count, AI_DAILY_LIMIT, '세지 않았다');
  });
});

test('사용자 계정(authenticated)은 사용량 함수를 직접 부를 수 없다', async () => {
  const u = await makeUser();
  await rejects(asUser(u.id, (c) => c.query(`select public.naru_ai_reserve($1, false)`, [u.id])), /permission denied/);
});
