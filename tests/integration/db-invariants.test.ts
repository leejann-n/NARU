import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { admin, asAnon, asUser, cleanup, makeUser } from './helpers';

after(cleanup);

const INTERNAL = ['grant_reward', 'naru_log_event', 'naru_notify', 'naru_recompute_cohorts', 'naru_rebuild_leagues'];
/** 읽기 전용 RPC (첫 줄 naru_assert_active 면제). 목록 밖의 authenticated RPC는 전부 첫 문장이 naru_assert_active 여야 한다. */
const READ_ONLY = ['demo_browse', 'evaluation_queue', 'league_board', 'list_notifications', 'get_audio_url', 'export_my_data', 'admin_queue',
  'naru_can_interact', 'naru_my_cohort', 'naru_can_play_recording', 'naru_can_play_path', 'my_profile', 'naru_is_admin', 'naru_balance', 'naru_assert_active', 'naru_kst_today', 'naru_week_start', 'naru_recommendation_blurred', 'naru_friend_request_cost'];

test('RLS 꺼진 public 테이블 0개', async () => {
  const r = await admin((c) => c.query(`select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity`));
  assert.deepEqual(r.rows, []);
});

test('내부 전용 함수 5개는 PUBLIC · anon · authenticated EXECUTE 없음', async () => {
  for (const f of INTERNAL) {
    const r = await admin((c) => c.query(
      `select p.oid::regprocedure::text sig,
              has_function_privilege('anon', p.oid, 'execute') anon,
              has_function_privilege('authenticated', p.oid, 'execute') auth,
              exists (select 1 from aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) a where a.grantee = 0 and a.privilege_type = 'EXECUTE') pub
       from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = $1`, [f]));
    assert.ok(r.rows.length >= 1, `${f} 없음`);
    for (const row of r.rows) assert.deepEqual({ anon: row.anon, auth: row.auth, pub: row.pub }, { anon: false, auth: false, pub: false }, row.sig);
  }
});

test('쓰기 RPC는 모두 첫 문장이 naru_assert_active', async () => {
  const r = await admin((c) => c.query(
    `select p.proname, p.prosrc from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.prokind = 'f' and p.prosecdef and has_function_privilege('authenticated', p.oid, 'execute')`));
  assert.ok(r.rows.length > 20, 'RPC가 너무 적다');
  const bad: string[] = [];
  for (const { proname, prosrc } of r.rows as { proname: string; prosrc: string }[]) {
    if (READ_ONLY.includes(proname) || INTERNAL.includes(proname)) continue;
    const b = prosrc.search(/\bbegin\b/i);
    if (b < 0 || !/^begin\s+perform\s+(public\.)?naru_assert_active\s*\(/i.test(prosrc.slice(b))) bad.push(proname);
  }
  assert.deepEqual(bad, []);
});

test('demo_browse 는 anon 실행 가능, 다른 RPC는 anon 불가', async () => {
  const r = await admin((c) => c.query(
    `select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.prokind = 'f' and has_function_privilege('anon', p.oid, 'execute')`));
  assert.deepEqual(r.rows.map((x) => x.proname), ['demo_browse']);
});

test('demo_browse 는 is_demo 행만 돌려주고 실제 사용자는 보이지 않는다', async () => {
  const real = await makeUser({ isDemo: false });
  for (const section of ['home', 'learn', 'exchange', 'league', 'my']) {
    const r = await asAnon((c) => c.query(`select public.demo_browse($1) as d`, [section]));
    const text = JSON.stringify(r.rows[0].d);
    assert.ok(!text.includes(real.id) && !text.includes(real.nickname), `${section}: 실제 사용자 노출`);
    assert.ok(!/birth_date|gender|cohort/i.test(text), `${section}: 비공개 필드 노출`);
  }
  const ids = await admin((c) => c.query(`select id from public.profiles where is_demo`));
  assert.ok(ids.rows.length >= 24, '시드 데모 계정이 부족');
});

test('anon 은 어떤 public 테이블도 읽지 못한다 (약관 · 콘텐츠 제외)', async () => {
  for (const t of ['profiles', 'private_profiles', 'consents', 'ledger', 'messages', 'recordings', 'reports']) {
    await assert.rejects(asAnon((c) => c.query(`select * from public.${t} limit 1`)), /permission denied|row-level/i, t);
  }
});

test('시드: 데모 계정 구성 · 관리자 1명 · 오늘의 한 문장 30일 · 미션 30 · 신조어 12 · AI 캐릭터 4 · 약관 v1', async () => {
  const r = await admin((c) => c.query(`select
    (select count(*)::int from public.profiles p join public.private_profiles pp on pp.user_id = p.id where p.is_demo and pp.cohort = 'adult' and p.country = 'kr') adult_kr,
    (select count(*)::int from public.profiles p join public.private_profiles pp on pp.user_id = p.id where p.is_demo and pp.cohort = 'adult' and p.country = 'jp') adult_jp,
    (select count(*)::int from public.profiles p join public.private_profiles pp on pp.user_id = p.id where p.is_demo and pp.cohort = 'minor' and p.country = 'kr') minor_kr,
    (select count(*)::int from public.profiles p join public.private_profiles pp on pp.user_id = p.id where p.is_demo and pp.cohort = 'minor' and p.country = 'jp') minor_jp,
    (select count(*)::int from public.user_roles where role = 'admin') admins,
    (select count(distinct date)::int from public.daily_sentences where language = 'ko') ds_ko,
    (select count(distinct date)::int from public.daily_sentences where language = 'ja') ds_ja,
    (select count(*)::int from public.missions where origin = 'curated') missions,
    (select count(*)::int from public.missions where min_cohort = 'adult') adult_missions,
    (select count(distinct category)::int from public.missions) categories,
    (select count(*)::int from public.slang_terms) slang,
    (select count(*)::int from public.ai_characters) ai_chars,
    (select count(*)::int from public.legal_documents where version = 1) legal`));
  assert.deepEqual(r.rows[0], { adult_kr: 8, adult_jp: 8, minor_kr: 4, minor_jp: 4, admins: 1, ds_ko: 30, ds_ja: 30, missions: 30,
    adult_missions: r.rows[0].adult_missions, categories: 10, slang: 12, ai_chars: 4, legal: r.rows[0].legal });
  assert.ok(r.rows[0].adult_missions > 0 && r.rows[0].legal >= 1);
});

test('constants.ts 와 naru_const_*() 가 같은 값', async () => {
  const src = readFileSync(new URL('../../src/core/constants.ts', import.meta.url), 'utf8');
  const num = (k: string) => Number(new RegExp(`export const ${k} = (\\d+)`).exec(src)![1]);
  const r = await admin((c) => c.query(`select public.naru_const_daily_token_earn_cap() cap, public.naru_const_token_cost_more_recommendations() cost_rec,
    public.naru_const_token_cost_friend_request() cost_fr, public.naru_const_free_recommendations_per_day() free_rec, public.naru_const_free_friend_requests_per_day() free_fr,
    public.naru_const_league_size() league, public.naru_const_signup_bonus() bonus, public.naru_const_adult_age() adult_age`));
  assert.deepEqual(r.rows[0], {
    cap: num('DAILY_TOKEN_EARN_CAP'), cost_rec: num('TOKEN_COST_MORE_RECOMMENDATIONS'), cost_fr: num('TOKEN_COST_FRIEND_REQUEST'),
    free_rec: num('FREE_RECOMMENDATIONS_PER_DAY'), free_fr: num('FREE_FRIEND_REQUESTS_PER_DAY'), league: num('LEAGUE_SIZE'),
    bonus: num('TOKEN_SIGNUP_BONUS'), adult_age: num('ADULT_AGE'),
  });
});

test('nickname 대소문자 무시 중복 불가 (C10)', async () => {
  const u = await makeUser();
  const v = await makeUser();
  await assert.rejects(admin((c) => c.query(`update public.profiles set nickname = $2 where id = $1`, [v.id, u.nickname.toUpperCase()])), /duplicate key|unique/i);
  void randomUUID; void asUser;
});

// ── ADR-018: 성인 기준은 국적과 무관하게 만 19세 ─────────────
import { readFileSync as readCases } from 'node:fs';
type CohortCase = { name: string; birth: string; today: string; expected: string };
for (const c of (JSON.parse(readCases(new URL('../cases/cohort.json', import.meta.url), 'utf8')) as { cases: CohortCase[] }).cases) {
  test(`SQL cohort.json: ${c.name}`, async () => {
    const r = await admin((cl) => cl.query(`select public.naru_cohort_of($1::date, $2::date) as v`, [c.birth, c.today]));
    assert.equal(r.rows[0].v, c.expected);
  });
}

test('ADR-018: 일본 국적 만 18세 → minor, 국적을 바꿔도 그룹이 안 바뀐다', async () => {
  const u = await makeUser({ country: 'JP' });
  await admin(async (c) => {
    // 오늘 기준 만 18세 (생일 하루 뒤)
    await c.query(`update public.private_profiles set birth_date = (public.naru_kst_today() - interval '18 years' - interval '1 day')::date where user_id = $1`, [u.id]);
    const jp = await c.query(`select public.naru_cohort($1) v`, [u.id]);
    assert.equal(jp.rows[0].v, 'minor');
    await c.query(`update public.profiles set country = 'kr' where id = $1`, [u.id]);
    const kr = await c.query(`select public.naru_cohort($1) v`, [u.id]);
    assert.equal(kr.rows[0].v, 'minor');
    // 일일 재계산 배치도 성인으로 올리지 않는다
    await c.query(`select public.naru_recompute_cohorts()`);
    const st = await c.query(`select cohort from public.private_profiles where user_id = $1`, [u.id]);
    assert.equal(st.rows[0].cohort, 'minor');
  });
});

test('ADR-018: complete_profile — 국적을 일본으로 고른 만 18세는 minor', async () => {
  const { randomUUID: uuid } = await import('node:crypto');
  const id = uuid();
  await admin((c) => c.query(`insert into auth.users (id, aud, role, email) values ($1, 'authenticated', 'authenticated', $2)`, [id, `${id}@test.local`]));
  try {
    await asUser(id, (c) => c.query(
      `select public.complete_profile($1, 'jp', 'ja', 'beginner', '{}', '{}', (public.naru_kst_today() - interval '18 years' - interval '1 day')::date, 'undisclosed', 'ja',
        '[{"kind":"terms","version":1},{"kind":"privacy","version":1},{"kind":"overseas_transfer","version":1},{"kind":"age14","version":1}]'::jsonb)`, ['j' + id.slice(0, 8)]));
    const r = await admin((c) => c.query(`select cohort from public.private_profiles where user_id = $1`, [id]));
    assert.equal(r.rows[0].cohort, 'minor');
  } finally {
    await admin((c) => c.query(`delete from auth.users where id = $1`, [id]));
  }
});
