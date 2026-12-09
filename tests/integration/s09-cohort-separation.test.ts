import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { admin, asUser, cleanup, makeUser, rejects, type TestUser } from './helpers';

// 미성년 ↔ 성인은 어떤 경로로도 만나지 않는다 (S-09). 같은 그룹은 통과해야 하므로(대조군) 거부가 "그냥 고장"이 아님을 함께 확인한다.
let minorKR: TestUser, minorJP: TestUser, adultKR: TestUser, adultJP: TestUser;
let recAdultJP: string; // 성인 일본인이 올린 한국어 녹음
let recMinorJP: string; // 미성년 일본인이 올린 한국어 녹음
let evalMinorKR: TestUser, evalAdultKR: TestUser;

const CANNOT = /naru:cannot_interact/;

before(async () => {
  minorKR = await makeUser({ country: 'KR', cohort: 'minor' });
  minorJP = await makeUser({ country: 'JP', cohort: 'minor' });
  adultKR = await makeUser({ country: 'KR', cohort: 'adult' });
  adultJP = await makeUser({ country: 'JP', cohort: 'adult' });
  evalMinorKR = minorKR;
  evalAdultKR = adultKR;
  recAdultJP = randomUUID();
  recMinorJP = randomUUID();
  await admin(async (c) => {
    for (const [id, owner, cohort] of [[recAdultJP, adultJP.id, 'adult'], [recMinorJP, minorJP.id, 'minor']]) {
      await c.query(
        `insert into public.recordings (id, owner_id, cohort, source, source_id, language, audio_path, duration_ms, visibility, status)
         values ($1, $2, $3, 'daily', 'seed', 'ko', $4, 3000, 'all_learners', 'pending')`, [id, owner, cohort, `${owner}/${id}.m4a`]);
    }
    // 과거에 생긴 (그룹이 달라진) 친구 관계가 남아 있어도 메시지는 막혀야 한다.
    const [a, b] = adultJP.id < minorKR.id ? [adultJP.id, minorKR.id] : [minorKR.id, adultJP.id];
    await c.query(`insert into public.friendships (user_a, user_b, status) values ($1, $2, 'active')`, [a, b]);
    const [x, y] = minorJP.id < minorKR.id ? [minorJP.id, minorKR.id] : [minorKR.id, minorJP.id];
    await c.query(`insert into public.friendships (user_a, user_b, status) values ($1, $2, 'active')`, [x, y]);
  });
});
after(cleanup);

const ids = (rows: { candidate_id: string }[]) => rows.map((r) => r.candidate_id);

test('S-09 추천: 미성년은 미성년만, 성인은 성인만', async () => {
  const minorJP2 = await makeUser({ country: 'JP', cohort: 'minor' }); // 이미 친구인 minorJP 는 추천에서 빠지므로 새 계정으로 대조
  const m = await asUser(minorKR.id, (c) => c.query(`select candidate_id from public.get_recommendations()`));
  assert.ok(ids(m.rows).includes(minorJP2.id), '대조군: 같은 그룹은 추천된다');
  assert.ok(!ids(m.rows).includes(adultJP.id), '성인이 미성년에게 추천됨');
  const a = await asUser(adultKR.id, (c) => c.query(`select candidate_id from public.get_recommendations()`));
  assert.ok(ids(a.rows).includes(adultJP.id));
  assert.ok(!ids(a.rows).includes(minorJP.id), '미성년이 성인에게 추천됨');
});

test('S-09 친구 신청: 그룹이 다르면 거부, 같으면 성공', async () => {
  await rejects(asUser(minorKR.id, (c) => c.query(`select public.send_friend_request($1)`, [adultJP.id])), CANNOT);
  await rejects(asUser(adultKR.id, (c) => c.query(`select public.send_friend_request($1)`, [minorJP.id])), CANNOT);
  await asUser(adultKR.id, (c) => c.query(`select public.send_friend_request($1)`, [adultJP.id]));
});

test('S-09 메시지: 남아 있는 친구 관계여도 그룹이 다르면 거부', async () => {
  await rejects(asUser(minorKR.id, (c) => c.query(`select public.send_message($1, 'hello')`, [adultJP.id])), CANNOT);
  await rejects(asUser(adultJP.id, (c) => c.query(`select public.send_message($1, 'hello')`, [minorKR.id])), CANNOT);
  await asUser(minorKR.id, (c) => c.query(`select public.send_message($1, '안녕')`, [minorJP.id]));
});

test('S-09 평가: 대기열에서 다른 그룹 녹음은 빈 결과, 제출 · 재생 URL은 거부', async () => {
  const q = await asUser(evalMinorKR.id, (c) => c.query(`select recording_id from public.evaluation_queue()`));
  const got = q.rows.map((r) => r.recording_id);
  assert.ok(got.includes(recMinorJP), '대조군: 같은 그룹 녹음은 보인다');
  assert.ok(!got.includes(recAdultJP), '성인 녹음이 미성년 평가 대기열에 보임');
  const q2 = await asUser(evalAdultKR.id, (c) => c.query(`select recording_id from public.evaluation_queue()`));
  const got2 = q2.rows.map((r) => r.recording_id);
  assert.ok(got2.includes(recAdultJP));
  assert.ok(!got2.includes(recMinorJP), '미성년 녹음이 성인 평가 대기열에 보임');

  await rejects(asUser(evalMinorKR.id, (c) => c.query(`select public.submit_evaluation($1, 4, 4, 4, 4, null, null)`, [recAdultJP])), CANNOT);
  await rejects(asUser(evalMinorKR.id, (c) => c.query(`select public.get_audio_url($1)`, [recAdultJP])), CANNOT);
  const ok = await asUser(evalMinorKR.id, (c) => c.query(`select public.get_audio_url($1) as u`, [recMinorJP]));
  assert.ok(ok.rows[0].u);
});

test('S-09 리그: 잘못 섞인 리그가 있어도 보드에는 같은 그룹만 나온다', async () => {
  const lg = randomUUID();
  await admin(async (c) => {
    await c.query(`insert into public.leagues (id, week_start, cohort) values ($1, public.naru_week_start(), 'minor')`, [lg]);
    for (const u of [minorKR, minorJP, adultJP]) await c.query(`insert into public.league_members (league_id, user_id, week_start) values ($1, $2, public.naru_week_start())`, [lg, u.id]);
  });
  const r = await asUser(minorKR.id, (c) => c.query(`select user_id from public.league_board('weekly')`));
  const got = r.rows.map((x) => x.user_id);
  assert.ok(got.includes(minorKR.id) && got.includes(minorJP.id));
  assert.ok(!got.includes(adultJP.id), '성인이 미성년 리그 보드에 보임');
});

test('S-09 RLS: 다른 그룹 프로필 · 남의 private_profiles는 읽히지 않는다', async () => {
  const p = await asUser(minorKR.id, (c) => c.query(`select id from public.profiles where id = any($1)`, [[adultJP.id, minorJP.id, minorKR.id]]));
  const got = p.rows.map((x) => x.id);
  assert.ok(got.includes(minorJP.id) && got.includes(minorKR.id));
  assert.ok(!got.includes(adultJP.id));
  const pp = await asUser(minorKR.id, (c) => c.query(`select user_id from public.private_profiles where user_id = any($1)`, [[minorJP.id, minorKR.id]]));
  assert.deepEqual(pp.rows.map((x) => x.user_id), [minorKR.id]);
});
