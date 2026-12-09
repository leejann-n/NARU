import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { admin, asUser, cleanup, makeUser } from './helpers';

after(cleanup);

test('S-06 중대 신고: 1명 → restricted · 숨김 · 자동 차단, 서로 다른 2명 → suspended · evidence_holds', async () => {
  const target = await makeUser();
  const r1 = await makeUser();
  const r2 = await makeUser();
  const rec = randomUUID();
  await admin((c) => c.query(
    `insert into public.recordings (id, owner_id, cohort, source, source_id, language, audio_path, duration_ms, visibility, status)
     values ($1, $2, 'adult', 'daily', 'seed', 'ko', $3, 3000, 'all_learners', 'pending')`, [rec, target.id, `${target.id}/${rec}.m4a`]));

  await asUser(r1.id, (c) => c.query(`select public.submit_report('recording', $1, 'illegal_filming', 'test')`, [rec]));
  let s = await admin((c) => c.query(
    `select (select status from public.profiles where id = $1) as st,
            (select status from public.recordings where id = $2) as rec,
            (select count(*)::int from public.blocks where blocker_id = $3 and blocked_id = $1) as blocked`, [target.id, rec, r1.id]));
  assert.deepEqual(s.rows[0], { st: 'restricted', rec: 'hidden', blocked: 1 });

  // 같은 신고자의 중복 신고는 1명으로 센다
  await asUser(r1.id, (c) => c.query(`select public.submit_report('recording', $1, 'illegal_filming', 'again')`, [rec]));
  s = await admin((c) => c.query(`select status st from public.profiles where id = $1`, [target.id]));
  assert.equal(s.rows[0].st, 'restricted');

  await asUser(r2.id, (c) => c.query(`select public.submit_report('recording', $1, 'minor_sexual', 'test')`, [rec]));
  s = await admin((c) => c.query(
    `select (select status from public.profiles where id = $1) as st,
            (select count(*)::int from public.evidence_holds eh join public.reports r on r.id = eh.report_id where r.target_user_id = $1) as holds`, [target.id]));
  assert.equal(s.rows[0].st, 'suspended');
  assert.ok(s.rows[0].holds >= 1, 'evidence_holds 가 만들어져야 함');
});

test('S-06 정지된 사용자는 쓰기 RPC가 거부된다 (naru_assert_active)', async () => {
  const u = await makeUser({ status: 'suspended' });
  const other = await makeUser();
  await assert.rejects(asUser(u.id, (c) => c.query(`select public.send_friend_request($1)`, [other.id])), /naru:account_not_active/);
});

test('S-06 일반 사용자는 admin_decide 를 호출할 수 없다', async () => {
  const u = await makeUser();
  await assert.rejects(asUser(u.id, (c) => c.query(`select public.admin_decide($1, 'ban', 'x')`, [randomUUID()])), /naru:not_admin/);
});
