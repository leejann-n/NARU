import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { admin, asUser, cleanup, give, makeUser, rejects } from './helpers';

// P02 리뷰(rules · safety)에서 나온 거부 · 경계 케이스. 구현 전에 먼저 실패하는 것을 확인한다.
after(cleanup);

const mkRec = async (owner: string) => {
  const id = randomUUID();
  await admin((c) => c.query(
    `insert into public.recordings (id, owner_id, cohort, source, source_id, language, audio_path, duration_ms, visibility, status)
     values ($1, $2, 'adult', 'daily', 'x', 'ko', $3, 3000, 'all_learners', 'pending')`, [id, owner, `${owner}/${id}.m4a`]));
  return id;
};

test('증거 보존: 중대 신고가 걸린 녹음은 본인이 지울 수 없다 (M5)', async () => {
  const target = await makeUser(); const rep = await makeUser();
  const rec = await mkRec(target.id);
  await asUser(rep.id, (c) => c.query(`select public.submit_report('recording', $1, 'illegal_filming', '')`, [rec]));
  await rejects(asUser(target.id, (c) => c.query(`select public.delete_recording($1)`, [rec])), /naru:evidence_hold/);
  const n = await admin((c) => c.query(`select count(*)::int n from public.recordings where id = $1`, [rec]));
  assert.equal(n.rows[0].n, 1);
});

test('동의 철회는 정지 계정도 할 수 있다 (K4)', async () => {
  const u = await makeUser({ status: 'suspended' });
  await admin((c) => c.query(`insert into public.consents (user_id, kind, version) values ($1, 'marketing', 1)`, [u.id]));
  await asUser(u.id, (c) => c.query(`select public.withdraw_consent('marketing')`));
  const r = await admin((c) => c.query(`select withdrawn_at from public.consents where user_id = $1`, [u.id]));
  assert.ok(r.rows[0].withdrawn_at);
});

test('동의 버전은 legal_documents에 있는 버전만 (K1)', async () => {
  const u = await makeUser();
  await rejects(asUser(u.id, (c) => c.query(`select public.record_consent('voice', 999)`)), /naru:invalid_consent/);
  await asUser(u.id, (c) => c.query(`select public.record_consent('voice', 1)`));
});

async function answerFor(authorId: string, mission: 'minor' | 'adult') {
  const m = await admin((c) => c.query(`select id from public.missions where origin = 'curated' and min_cohort = $1 and language = 'ko' limit 1`, [mission]));
  const a = randomUUID();
  await admin((c) => c.query(`insert into public.mission_answers (id, mission_id, author_id, source, age_group, text) values ($1, $2, $3, 'native', 'common', 'x')`, [a, m.rows[0].id, authorId]));
  return a;
}

test('답변 감사: 그룹이 다르면 원장 target_id에 상대 UUID가 남지 않는다 (C1 · C5)', async () => {
  const author = await makeUser({ cohort: 'minor' }); const sender = await makeUser({ cohort: 'adult', country: 'JP' });
  const a = await answerFor(author.id, 'minor');
  await asUser(sender.id, (c) => c.query(`select public.react_answer($1)`, [a]));
  const r = await admin((c) => c.query(`select target_id from public.ledger where user_id = $1 and reason = 'thanked'`, [author.id]));
  assert.ok(r.rows.length >= 1);
  for (const row of r.rows) assert.ok(!String(row.target_id).includes(sender.id), '보낸 사람 UUID가 원장에 남음');
});

test('답변 감사: 같은 사람이 같은 작성자의 다른 답변에 또 감사해도 보상은 한 번 (R1 보낸 사람·대상별 1회)', async () => {
  const author = await makeUser({ nativeLanguage: 'ko' }); const sender = await makeUser({ country: 'JP' });
  const a1 = await answerFor(author.id, 'minor'); const a2 = await answerFor(author.id, 'minor');
  await asUser(sender.id, (c) => c.query(`select public.react_answer($1)`, [a1]));
  await asUser(sender.id, (c) => c.query(`select public.react_answer($1)`, [a2]));
  const r = await admin((c) => c.query(`select count(*)::int n from public.ledger where user_id = $1 and reason = 'thanked' and currency = 'rp'`, [author.id]));
  assert.equal(r.rows[0].n, 1);
});

test('답변 감사: 성인 지향 미션 답변에는 미성년이 반응할 수 없다 (L3)', async () => {
  const author = await makeUser({ nativeLanguage: 'ko' }); const kid = await makeUser({ cohort: 'minor', country: 'JP' });
  const a = await answerFor(author.id, 'adult');
  await rejects(asUser(kid.id, (c) => c.query(`select public.react_answer($1)`, [a])), /naru:not_found/);
});

test('리그 overall 순위에 데모 계정은 나오지 않는다 (G2)', async () => {
  const me = await makeUser();
  const demo = await makeUser({ isDemo: true });
  const r = await asUser(me.id, (c) => c.query(`select user_id from public.league_board('overall')`));
  assert.ok(!r.rows.some((x) => x.user_id === demo.id));
});

test('관리자 기각: 이미 처리된 신고는 다시 결정할 수 없고, 다른 사유의 정지는 풀리지 않는다', async () => {
  const adm = await makeUser(); const target = await makeUser(); const rep = await makeUser();
  await admin((c) => c.query(`insert into public.user_roles (user_id, role) values ($1, 'admin')`, [adm.id]));
  const rid = (await asUser(rep.id, (c) => c.query(`select public.submit_report('user', $1, 'harassment', '') as r`, [target.id]))).rows[0].r;
  await admin((c) => c.query(`update public.profiles set status = 'suspended', suspended_until = now() + interval '7 days' where id = $1`, [target.id]));
  await admin((c) => c.query(`insert into public.moderation_actions (target_user_id, action) values ($1, 'suspend_7d')`, [target.id]));
  await asUser(adm.id, (c) => c.query(`select public.admin_decide($1, 'dismiss', '')`, [rid]));
  const s = await admin((c) => c.query(`select status from public.profiles where id = $1`, [target.id]));
  assert.equal(s.rows[0].status, 'suspended');
  await rejects(asUser(adm.id, (c) => c.query(`select public.admin_decide($1, 'ban', '')`, [rid])), /naru:not_found/);
});

test('신고 삭제 확정(평가 · 답변 대상 조치)이면 작성자 RP −10 (RULES RP 표)', async () => {
  const adm = await makeUser(); const author = await makeUser({ nativeLanguage: 'ko' }); const rep = await makeUser();
  await admin((c) => c.query(`insert into public.user_roles (user_id, role) values ($1, 'admin')`, [adm.id]));
  const a = await answerFor(author.id, 'minor');
  const rid = (await asUser(rep.id, (c) => c.query(`select public.submit_report('answer', $1, 'harassment', '') as r`, [a]))).rows[0].r;
  await asUser(adm.id, (c) => c.query(`select public.admin_decide($1, 'warn', '')`, [rid]));
  const r = await admin((c) => c.query(`select amount from public.ledger where user_id = $1 and currency = 'rp' and reason = 'report_confirmed' and target_id = $2`, [author.id, rid]));
  assert.deepEqual(r.rows.map((x) => x.amount), [-10]);
  void give;
});
