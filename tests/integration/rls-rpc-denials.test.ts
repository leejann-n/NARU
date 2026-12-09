import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { admin, asUser, cleanup, makeUser, rejects, type TestUser } from './helpers';

// 거부되어야 하는 경우를 RLS · RPC마다 하나씩. (테스트 먼저 — 구현 전에 실패하는 것을 확인한 뒤 구현한다.)
let me: TestUser, other: TestUser, banned: TestUser, suspended: TestUser, restricted: TestUser, admin1: TestUser;
const dummy = randomUUID();

before(async () => {
  me = await makeUser(); other = await makeUser();
  banned = await makeUser({ status: 'banned' }); suspended = await makeUser({ status: 'suspended' });
  restricted = await makeUser({ status: 'restricted' }); admin1 = await makeUser();
  await admin(async (c) => {
    await c.query(`insert into public.notifications (user_id, kind, payload) values ($1, 'thanked', '{}')`, [other.id]);
    await c.query(`insert into public.consents (user_id, kind, version, granted_at) values ($1, 'terms', 1, now())`, [other.id]);
    await c.query(`insert into public.ledger (user_id, currency, amount, reason, target_id, kst_date) values ($1, 'token', 3, 'seed', 'x', public.naru_kst_today())`, [other.id]);
    await c.query(`insert into public.user_roles (user_id, role) values ($1, 'admin')`, [admin1.id]);
  });
});
after(cleanup);

test('모든 public 테이블: authenticated · anon 직접 INSERT/UPDATE/DELETE 권한 없음 (쓰기는 RPC만)', async () => {
  const r = await admin((c) => c.query(`select c.relname,
      has_table_privilege('authenticated', c.oid, 'insert') i, has_table_privilege('authenticated', c.oid, 'update') u, has_table_privilege('authenticated', c.oid, 'delete') d,
      has_table_privilege('anon', c.oid, 'insert') ai, has_table_privilege('anon', c.oid, 'update') au, has_table_privilege('anon', c.oid, 'delete') ad
    from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind in ('r', 'p')`));
  const bad = r.rows.filter((x) => x.i || x.u || x.d || x.ai || x.au || x.ad).map((x) => x.relname);
  assert.deepEqual(bad, []);
});

test('RLS: 다른 사람의 알림 · 동의 · 원장은 보이지 않는다', async () => {
  for (const t of ['notifications', 'consents', 'ledger']) {
    const r = await asUser(me.id, (c) => c.query(`select 1 from public.${t} where user_id = $1`, [other.id]));
    assert.equal(r.rowCount, 0, t);
  }
});

test('RLS: 일반 사용자는 user_roles · evidence_holds · banned_identities · moderation_actions 를 읽지 못한다', async () => {
  for (const t of ['user_roles', 'evidence_holds', 'banned_identities', 'moderation_actions']) {
    const r = await asUser(me.id, (c) => c.query(`select 1 from public.${t}`));
    assert.equal(r.rowCount, 0, t);
  }
});

test('RLS: 관리자는 user_roles 를 읽을 수 있다 (대조군)', async () => {
  const r = await asUser(admin1.id, (c) => c.query(`select 1 from public.user_roles where user_id = $1`, [admin1.id]));
  assert.equal(r.rowCount, 1);
});

test('RLS: 다른 사람의 신고 · 차단 · 메시지 · 녹음은 보이지 않는다', async () => {
  for (const t of ['reports', 'blocks', 'messages', 'recordings']) {
    const r = await asUser(me.id, (c) => c.query(`select 1 from public.${t}`));
    assert.equal(r.rowCount, 0, t);
  }
});

const WRITE_RPCS: [string, string, unknown[]][] = [
  ['record_consent', `select public.record_consent('voice', 1)`, []],
  ['submit_recording', `select public.submit_recording('daily', 'x', 'ko', $1, 3000, 'evaluators_only')`, [`${dummy}/a.m4a`]],
  ['submit_evaluation', `select public.submit_evaluation($1, 4, 4, 4, 4, null, null)`, [dummy]],
  ['react_to_evaluation', `select public.react_to_evaluation($1, true, true)`, [dummy]],
  ['submit_mission_answer', `select public.submit_mission_answer($1, 'native', 'common', 'text', null)`, [dummy]],
  ['react_answer', `select public.react_answer($1)`, [dummy]],
  ['ask_natives', `select public.ask_natives('질문', 'ko')`, []],
  ['confirm_slang', `select public.confirm_slang($1)`, [dummy]],
  ['mark_notifications_read', `select public.mark_notifications_read(array[$1]::uuid[])`, [dummy]],
  ['get_recommendations', `select * from public.get_recommendations()`, []],
  ['unlock_more_recommendations', `select * from public.unlock_more_recommendations()`, []],
  ['send_friend_request', `select public.send_friend_request($1)`, [dummy]],
  ['respond_friend_request', `select public.respond_friend_request($1, true)`, [dummy]],
  ['send_message', `select public.send_message($1, 'hi')`, [dummy]],
  ['block_user', `select public.block_user($1)`, [dummy]],
  ['unblock_user', `select public.unblock_user($1)`, [dummy]],
  ['submit_report', `select public.submit_report('user', $1, 'spam', '')`, [dummy]],
];

for (const [name, sql, args] of WRITE_RPCS) {
  test(`RPC ${name}: banned · suspended 계정은 거부 (naru:account_not_active)`, async () => {
    for (const u of [banned, suspended]) await rejects(asUser(u.id, (c) => c.query(sql, args)), /naru:account_not_active/);
  });
}

// delete_recording 은 정지 계정도 자기 녹음은 지울 수 있다(개인정보 삭제권, naru_assert_active('any')) — 아래 별도 테스트
test('RPC: 로그인 없는 호출(anon)은 쓰기 RPC 전부 권한 오류', async () => {
  const { asAnon } = await import('./helpers');
  for (const [, sql, args] of WRITE_RPCS) await rejects(asAnon((c) => c.query(sql, args)), /permission denied/i);
});

test('RPC: restricted 계정은 메시지 · 친구 신청 · 평가를 보낼 수 없다 (M1)', async () => {
  await rejects(asUser(restricted.id, (c) => c.query(`select public.send_friend_request($1)`, [other.id])), /naru:restricted/);
  await rejects(asUser(restricted.id, (c) => c.query(`select public.send_message($1, 'hi')`, [other.id])), /naru:restricted/);
  await rejects(asUser(restricted.id, (c) => c.query(`select public.submit_evaluation($1, 4, 4, 4, 4, null, null)`, [dummy])), /naru:restricted/);
});

test('RPC: 음성 동의 없이는 녹음을 제출할 수 없다 (V1)', async () => {
  await rejects(asUser(me.id, (c) => c.query(`select public.submit_recording('daily', 'x', 'ko', $1, 3000, 'evaluators_only')`, [`${me.id}/a.m4a`])), /naru:voice_consent_required/);
});

test('RPC: 친구가 아니면 메시지 거부 (X5), 자기 자신에게 친구 신청 거부', async () => {
  await rejects(asUser(me.id, (c) => c.query(`select public.send_message($1, 'hi')`, [other.id])), /naru:not_friends/);
  await rejects(asUser(me.id, (c) => c.query(`select public.send_friend_request($1)`, [me.id])), /naru:cannot_interact/);
});

test('RPC: 일반 사용자는 admin_queue · admin_decide · admin_resolve_appeal 불가', async () => {
  await rejects(asUser(me.id, (c) => c.query(`select * from public.admin_queue()`)), /naru:not_admin/);
  await rejects(asUser(me.id, (c) => c.query(`select public.admin_decide($1, 'ban', '')`, [dummy])), /naru:not_admin/);
  await rejects(asUser(me.id, (c) => c.query(`select public.admin_resolve_appeal($1, 'accept')`, [dummy])), /naru:not_admin/);
});

test('RPC: 내부 함수는 authenticated 가 호출하면 권한 오류 (naru_notify · naru_log_event · naru_recompute_cohorts · naru_rebuild_leagues)', async () => {
  for (const sql of [
    `select public.naru_notify('${me.id}', 'thanked', '{}')`, `select public.naru_log_event('signup_completed', '{}')`,
    `select public.naru_recompute_cohorts()`, `select public.naru_rebuild_leagues()`,
  ]) await rejects(asUser(me.id, (c) => c.query(sql)), /permission denied/i);
});

test('RPC: 알림 payload에 비공개 키(나이 · 성별 · 그룹)는 거부 (N4)', async () => {
  await rejects(admin((c) => c.query(`select public.naru_notify($1, 'thanked', '{"cohort":"minor"}')`, [me.id])), /naru:forbidden_payload/);
});

test('RPC: 이벤트에 허용되지 않은 이름은 거부 (E2)', async () => {
  await rejects(admin((c) => c.query(`select public.naru_log_event('page_view', '{}', $1)`, [me.id])), /naru:unknown_event/);
});

test('RPC: 본인 알림만 읽음 처리 · 목록 (H-03)', async () => {
  const mine = await asUser(me.id, (c) => c.query(`select public.list_notifications() as l`));
  assert.ok(!JSON.stringify(mine.rows[0].l).includes(other.id));
});

test('RPC delete_recording: 정지 계정도 본인 녹음은 지울 수 있지만 남의 녹음은 못 지운다', async () => {
  const rec = randomUUID();
  await admin((c) => c.query(
    `insert into public.recordings (id, owner_id, cohort, source, source_id, language, audio_path, duration_ms, visibility, status)
     values ($1, $2, 'adult', 'daily', 'x', 'ja', $3, 3000, 'evaluators_only', 'pending')`, [rec, suspended.id, `${suspended.id}/${rec}.m4a`]));
  await rejects(asUser(banned.id, (c) => c.query(`select public.delete_recording($1)`, [rec])), /naru:not_found/);
  await asUser(suspended.id, (c) => c.query(`select public.delete_recording($1)`, [rec]));
  const n = await admin((c) => c.query(`select count(*)::int n from public.recordings where id = $1`, [rec]));
  assert.equal(n.rows[0].n, 0);
});
