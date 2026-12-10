// P11 서버 이월: M4 신고자 남용 제한 · 평가/신조어 숨김 · 계정 삭제 준비 · 증거 사본/파기
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { admin, asUser, cleanup, makeUser, rejects } from './helpers';

const holdIds: string[] = [];
const slangIds: string[] = [];
after(async () => {
  await admin(async (c) => {
    if (holdIds.length) await c.query(`delete from public.evidence_holds where id = any($1)`, [holdIds]);
    if (slangIds.length) await c.query(`delete from public.slang_terms where id = any($1)`, [slangIds]);
  });
  await cleanup();
});

async function makeRec(owner: string): Promise<string> {
  const rec = randomUUID();
  await admin((c) => c.query(
    `insert into public.recordings (id, owner_id, cohort, source, source_id, language, audio_path, duration_ms, visibility, status)
     values ($1, $2, 'adult', 'daily', 'seed', 'ko', $3, 3000, 'all_learners', 'pending')`, [rec, owner, `${owner}/${rec}.m4a`]));
  return rec;
}
async function makeEval(rec: string, evaluator: string): Promise<string> {
  const r = await admin((c) => c.query(
    `insert into public.evaluations (recording_id, evaluator_id, pronunciation, intonation, speed, naturalness, good_point, improve_point)
     values ($1, $2, 3, 3, 3, 3, 'x', 'y') returning id`, [rec, evaluator]));
  return r.rows[0].id;
}
async function makeAnswer(author: string): Promise<string> {
  const r = await admin((c) => c.query(
    `insert into public.mission_answers (mission_id, author_id, source, age_group, text) values ((select id from public.missions limit 1), $1, 'native', 'common', 'hi') returning id`, [author]));
  return r.rows[0].id;
}
async function makeAdmin(): Promise<string> {
  const a = await makeUser();
  await admin((c) => c.query(`insert into public.user_roles (user_id, role) values ($1, 'admin')`, [a.id]));
  return a.id;
}
/** 허위 신고(기각 확정) n건을 daysAgo일 전에 만든다. */
async function seedDismissed(reporter: string, n: number, daysAgo: number): Promise<void> {
  const t = await makeUser();
  for (let i = 0; i < n; i++) {
    await admin(async (c) => {
      const r = await c.query(
        `insert into public.reports (reporter_id, target_type, target_id, target_user_id, reason, severity, status)
         values ($1, 'user', $2::text, $2::uuid, 'spam', 'low', 'dismissed') returning id`, [reporter, t.id]);
      await c.query(
        `insert into public.moderation_actions (target_user_id, report_id, action, created_at) values ($1, $2, 'dismiss', now() - make_interval(days => $3))`, [t.id, r.rows[0].id, daysAgo]);
    });
  }
}

test('M4: 허위 신고 확정 3회 → 30일간 submit_report 거부, 2회·30일 경과는 허용', async () => {
  const target = await makeUser();
  const two = await makeUser();
  await seedDismissed(two.id, 2, 1);
  await asUser(two.id, (c) => c.query(`select public.submit_report('user', $1, 'spam', '')`, [target.id]));

  const three = await makeUser();
  await seedDismissed(three.id, 3, 1);
  await rejects(asUser(three.id, (c) => c.query(`select public.submit_report('user', $1, 'spam', '')`, [target.id])), /naru:reporter_restricted/);
  // 중대 신고도 같은 제한(신고 기능 자체 제한)
  await rejects(asUser(three.id, (c) => c.query(`select public.submit_report('user', $1, 'illegal_filming', '')`, [target.id])), /naru:reporter_restricted/);

  const old = await makeUser();
  await seedDismissed(old.id, 3, 31);
  await asUser(old.id, (c) => c.query(`select public.submit_report('user', $1, 'spam', '')`, [target.id]));

  const consts = await admin((c) => c.query(`select public.naru_const_false_report_limit() lim, public.naru_const_reporter_restrict_days() d`));
  assert.deepEqual(consts.rows[0], { lim: 3, d: 30 });
});

test('평가 코멘트 · 답변 중대 신고 → 숨김 + 증거 snapshot, 일반 신고는 숨기지 않음, 기각하면 복원', async () => {
  const owner = await makeUser();
  const ev = await makeUser();
  const rep = await makeUser();
  const adm = await makeAdmin();
  const rec = await makeRec(owner.id);
  const evId = await makeEval(rec, ev.id);

  // 일반 신고: 숨김 없음
  await asUser(rep.id, (c) => c.query(`select public.submit_report('evaluation', $1, 'harassment', '')`, [evId]));
  let s = await admin((c) => c.query(`select hidden from public.evaluations where id = $1`, [evId]));
  assert.equal(s.rows[0].hidden, false);

  // 중대 신고: 숨김
  const crit = await asUser(rep.id, (c) => c.query(`select public.submit_report('evaluation', $1, 'minor_sexual', '') id`, [evId]));
  s = await admin((c) => c.query(`select hidden from public.evaluations where id = $1`, [evId]));
  assert.equal(s.rows[0].hidden, true);
  const vis = await asUser(owner.id, (c) => c.query(`select id from public.evaluations where id = $1`, [evId]));
  assert.equal(vis.rowCount, 0, '숨긴 평가는 녹음 주인에게도 보이지 않음');
  const hold = await admin((c) => c.query(`select id, snapshot from public.evidence_holds where report_id = $1`, [crit.rows[0].id]));
  holdIds.push(...hold.rows.map((r) => r.id));
  assert.equal(hold.rows[0].snapshot.evaluation.id, evId);

  // 답변
  const aId = await makeAnswer(ev.id);
  const aRep = await asUser(rep.id, (c) => c.query(`select public.submit_report('answer', $1, 'sex_solicitation', '') id`, [aId]));
  const ah = await admin((c) => c.query(`select id, snapshot from public.evidence_holds where report_id = $1`, [aRep.rows[0].id]));
  holdIds.push(...ah.rows.map((r) => r.id));
  assert.equal(ah.rows[0].snapshot.answer.id, aId);
  s = await admin((c) => c.query(`select status from public.mission_answers where id = $1`, [aId]));
  assert.equal(s.rows[0].status, 'hidden');

  // 관리자 기각 → 복원 (평가 대상 모든 열린 중대 신고가 사라진 뒤)
  const open = await admin((c) => c.query(`select id from public.reports where target_id = $1 and status = 'open'`, [evId]));
  for (const r of open.rows) await asUser(adm, (c) => c.query(`select public.admin_decide($1, 'dismiss', 'ok')`, [r.id]));
  s = await admin((c) => c.query(`select hidden from public.evaluations where id = $1`, [evId]));
  assert.equal(s.rows[0].hidden, false);
  await asUser(adm, (c) => c.query(`select public.admin_decide($1, 'dismiss', 'ok')`, [aRep.rows[0].id]));
  s = await admin((c) => c.query(`select status from public.mission_answers where id = $1`, [aId]));
  assert.equal(s.rows[0].status, 'published');
});

test('신조어 중대 신고 → 숨김(목록에서 사라짐), 일반 신고는 유지, 기각하면 복원', async () => {
  const rep = await makeUser();
  const adm = await makeAdmin();
  const sl = await admin((c) => c.query(`insert into public.slang_terms (language, term, meaning) values ('ko', 'tstterm', 'm') returning id`));
  const id = sl.rows[0].id;
  slangIds.push(id);

  await asUser(rep.id, (c) => c.query(`select public.submit_report('slang', $1, 'spam', '')`, [id]));
  let v = await asUser(rep.id, (c) => c.query(`select id from public.slang_terms where id = $1`, [id]));
  assert.equal(v.rowCount, 1);

  const r = await asUser(rep.id, (c) => c.query(`select public.submit_report('slang', $1, 'sex_solicitation', '') id`, [id]));
  v = await asUser(rep.id, (c) => c.query(`select id from public.slang_terms where id = $1`, [id]));
  assert.equal(v.rowCount, 0);
  const h = await admin((c) => c.query(`select id, snapshot from public.evidence_holds where report_id = $1`, [r.rows[0].id]));
  holdIds.push(...h.rows.map((x) => x.id));
  assert.equal(h.rows[0].snapshot.slang.id, id);

  await asUser(adm, (c) => c.query(`select public.admin_decide($1, 'dismiss', 'ok')`, [r.rows[0].id]));
  v = await asUser(rep.id, (c) => c.query(`select id from public.slang_terms where id = $1`, [id]));
  assert.equal(v.rowCount, 1);
});

test('계정 삭제 준비: 앱 역할 실행 불가, 음성 경로 반환, 삭제 후 uid 행 0 (증거 보관 제외), 영구 정지는 banned_identities 유지', async () => {
  const u = await makeUser();
  const target = await makeUser({ status: 'banned' });
  const rec = await makeRec(u.id);
  const evidenceRec = await makeRec(u.id);
  const reporter = await makeUser();
  // u 가 신고당해 증거가 걸린 녹음 + 친구/차단/알림 등 흩어진 행
  const crit = await asUser(reporter.id, (c) => c.query(`select public.submit_report('recording', $1, 'illegal_filming', '') id`, [evidenceRec]));
  const hold = await admin((c) => c.query(`select id, audio_source_path, audio_copy_path from public.evidence_holds where report_id = $1`, [crit.rows[0].id]));
  holdIds.push(hold.rows[0].id);
  assert.equal(hold.rows[0].audio_source_path, `${u.id}/${evidenceRec}.m4a`);
  assert.equal(hold.rows[0].audio_copy_path, null);
  await admin((c) => c.query(`insert into public.blocks (blocker_id, blocked_id) values ($1, $2) on conflict do nothing`, [u.id, reporter.id]));

  await rejects(asUser(u.id, (c) => c.query(`select public.naru_prepare_account_deletion($1)`, [u.id])), /permission denied/);

  const prep = await admin((c) => c.query(`select public.naru_prepare_account_deletion($1) p`, [u.id]));
  const p = prep.rows[0].p;
  assert.deepEqual([...p.paths].sort(), [`${u.id}/${rec}.m4a`, `${u.id}/${evidenceRec}.m4a`].sort());
  assert.deepEqual(p.uncopied_evidence_paths, [`${u.id}/${evidenceRec}.m4a`], '사본 전인 증거 원본은 Edge Function 이 먼저 복사해야 함');
  assert.equal(p.banned, false);

  // Edge Function 의 마지막 단계: auth 사용자 삭제(cascade)
  await admin((c) => c.query(`delete from auth.users where id = $1`, [u.id]));
  const left = await admin(async (c) => {
    const cols = await c.query(`select table_name, column_name from information_schema.columns
      where table_schema = 'public' and data_type = 'uuid' and table_name in (select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE')`);
    const found: string[] = [];
    for (const { table_name, column_name } of cols.rows) {
      const r = await c.query(`select count(*)::int n from public.${table_name} where ${column_name} = $1`, [u.id]);
      if (r.rows[0].n > 0) found.push(`${table_name}.${column_name}=${r.rows[0].n}`);
    }
    return found;
  });
  assert.deepEqual(left, [], '삭제 후 해당 uid 행은 없어야 함');
  const kept = await admin((c) => c.query(`select count(*)::int n from public.evidence_holds where id = $1`, [hold.rows[0].id]));
  assert.equal(kept.rows[0].n, 1, '증거 보관소는 보존');

  // 영구 정지: 준비 단계에서 banned_identities 보장, 삭제 후에도 유지
  const hash = (await admin((c) => c.query(`select unnest(public.naru_identity_hashes($1)) h`, [target.id]))).rows[0].h;
  const p2 = (await admin((c) => c.query(`select public.naru_prepare_account_deletion($1) p`, [target.id]))).rows[0].p;
  assert.equal(p2.banned, true);
  await admin((c) => c.query(`delete from auth.users where id = $1`, [target.id]));
  const bi = await admin((c) => c.query(`select count(*)::int n from public.banned_identities where identity_hash = $1`, [hash]));
  assert.equal(bi.rows[0].n, 1);
  await admin((c) => c.query(`delete from public.banned_identities where identity_hash = $1`, [hash]));
});

test('증거 사본: 대기 목록 → 사본 경로 기록(내부 전용), 1년 경과 파기 cron', async () => {
  const owner = await makeUser();
  const rep = await makeUser();
  const rec = await makeRec(owner.id);
  const crit = await asUser(rep.id, (c) => c.query(`select public.submit_report('recording', $1, 'illegal_filming', '') id`, [rec]));
  const h = await admin((c) => c.query(`select id from public.evidence_holds where report_id = $1`, [crit.rows[0].id]));
  const hid = h.rows[0].id;
  holdIds.push(hid);

  const pending = await admin((c) => c.query(`select * from public.naru_pending_evidence_copies()`));
  assert.ok(pending.rows.some((r) => r.hold_id === hid && r.source_path === `${owner.id}/${rec}.m4a`));
  await rejects(asUser(owner.id, (c) => c.query(`select * from public.naru_pending_evidence_copies()`)), /permission denied/);
  await rejects(asUser(owner.id, (c) => c.query(`select public.naru_set_evidence_copy($1, 'x')`, [hid])), /permission denied/);

  await admin((c) => c.query(`select public.naru_set_evidence_copy($1, $2)`, [hid, `${hid}.m4a`]));
  const after1 = await admin((c) => c.query(`select audio_copy_path from public.evidence_holds where id = $1`, [hid]));
  assert.equal(after1.rows[0].audio_copy_path, `${hid}.m4a`);
  const pending2 = await admin((c) => c.query(`select * from public.naru_pending_evidence_copies()`));
  assert.ok(!pending2.rows.some((r) => r.hold_id === hid));

  // 파기: 만료 + 사본 파일 없음 → cron 함수가 삭제. 사본 파일 있음 → Edge(파일 삭제) 후에만.
  const noFile = randomUUID();
  const withFile = randomUUID();
  await admin(async (c) => {
    await c.query(`insert into public.evidence_holds (report_id, snapshot, retain_until) values ($1, '{}', now() - interval '1 day')`, [noFile]);
    await c.query(`insert into public.evidence_holds (report_id, snapshot, audio_copy_path, retain_until) values ($1, '{}', 'old.m4a', now() - interval '1 day')`, [withFile]);
  });
  const n = await admin((c) => c.query(`select public.naru_purge_evidence_holds(false) n`));
  assert.ok(n.rows[0].n >= 1);
  const rows = await admin((c) => c.query(`select report_id from public.evidence_holds where report_id = any($1)`, [[noFile, withFile]]));
  assert.deepEqual(rows.rows.map((r) => r.report_id), [withFile]);
  const exp = await admin((c) => c.query(`select * from public.naru_expired_evidence_files()`));
  assert.ok(exp.rows.some((r) => r.path === 'old.m4a'));
  await admin((c) => c.query(`select public.naru_purge_evidence_holds(true)`));
  const rows2 = await admin((c) => c.query(`select 1 from public.evidence_holds where report_id = $1`, [withFile]));
  assert.equal(rows2.rowCount, 0);
  // 아직 안 지난 것은 건드리지 않음
  assert.equal((await admin((c) => c.query(`select 1 from public.evidence_holds where id = $1`, [hid]))).rowCount, 1);

  const cron = await admin((c) => c.query(`select schedule from cron.job where jobname = 'naru-purge-evidence-holds'`));
  assert.equal(cron.rowCount, 1);
});
