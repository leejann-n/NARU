import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { admin, asUser, cleanup, makeUser, rejects } from './helpers';

// P06 후속: 음성 동의 철회 시 선택 — 'delete'(모두 삭제) / 'keep_private'(본인만 재생 · 새 평가 없음).
after(cleanup);

async function withRecording() {
  const owner = await makeUser({ nativeLanguage: 'ko' });
  await admin((c) => c.query(`insert into public.consents (user_id, kind, version) values ($1, 'voice', 1)`, [owner.id]));
  const rid = await asUser(owner.id, (c) => c.query(`select public.submit_recording('daily', 'x', 'ja', $1, 3000, 'all_learners') as id`, [`${owner.id}/a.m4a`])).then((r) => r.rows[0].id as string);
  return { owner, rid };
}

test('철회할 때 녹음 처리를 고르지 않으면 거부된다', async () => {
  const { owner } = await withRecording();
  await rejects(asUser(owner.id, (c) => c.query(`select public.withdraw_consent('voice')`)), /naru:recordings_choice_required/);
  await rejects(asUser(owner.id, (c) => c.query(`select public.withdraw_consent('voice', 'whatever')`)), /naru:recordings_choice_required/);
  const r = await admin((c) => c.query(`select withdrawn_at from public.consents where user_id = $1 and kind = 'voice'`, [owner.id]));
  assert.equal(r.rows[0].withdrawn_at, null, '거부되면 동의도 철회되지 않는다');
});

test("'delete': 내 녹음이 모두 지워지고 파일 경로를 돌려준다", async () => {
  const { owner, rid } = await withRecording();
  const out = await asUser(owner.id, (c) => c.query(`select public.withdraw_consent('voice', 'delete') as r`)).then((r) => r.rows[0].r);
  assert.deepEqual(out.deleted_paths, [`${owner.id}/a.m4a`]);
  const left = await admin((c) => c.query(`select 1 from public.recordings where id = $1`, [rid]));
  assert.equal(left.rowCount, 0);
});

test("'keep_private': 녹음은 남고 본인만 재생, 다른 사람은 재생 · 평가 · 대기열에서 제외", async () => {
  const { owner, rid } = await withRecording();
  const native = await makeUser({ nativeLanguage: 'ja' });   // 일본어 원어민(같은 그룹) = 평가 자격
  const queueBefore = await asUser(native.id, (c) => c.query(`select recording_id from public.evaluation_queue()`));
  assert.ok(queueBefore.rows.some((x) => x.recording_id === rid));
  const out = await asUser(owner.id, (c) => c.query(`select public.withdraw_consent('voice', 'keep_private') as r`)).then((r) => r.rows[0].r);
  assert.deepEqual(out.deleted_paths, []);
  assert.equal((await admin((c) => c.query(`select owner_only from public.recordings where id = $1`, [rid]))).rows[0].owner_only, true);
  assert.equal((await asUser(owner.id, (c) => c.query(`select public.naru_can_play_recording($1) as ok`, [rid]))).rows[0].ok, true);
  assert.equal((await asUser(native.id, (c) => c.query(`select public.naru_can_play_recording($1) as ok`, [rid]))).rows[0].ok, false);
  const queueAfter = await asUser(native.id, (c) => c.query(`select recording_id from public.evaluation_queue()`));
  assert.ok(!queueAfter.rows.some((x) => x.recording_id === rid));
  await rejects(asUser(native.id, (c) => c.query(`select public.submit_evaluation($1, 4, 4, 4, 4, null, null)`, [rid])), /naru:not_found/);
});
