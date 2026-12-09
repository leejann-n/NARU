import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID, createHash } from 'node:crypto';
import { admin, asUser, cleanup, makeUser, rejects } from './helpers';

// P04 이월 항목: 설정 변경 RPC(update_my_settings) · 재가입 차단을 소셜 provider sub 해시까지 확장.
after(cleanup);

const CONSENTS = `'[{"kind":"terms","version":1},{"kind":"privacy","version":1},{"kind":"overseas_transfer","version":1},{"kind":"age14","version":1}]'::jsonb`;
const created: string[] = [];
after(async () => {
  if (created.length) await admin((c) => c.query(`delete from auth.users where id = any($1)`, [created]));
});

/** 프로필 없는 새 auth 사용자(+선택적으로 소셜 identity). */
async function newAuthUser(o: { email?: string | null; identities?: { provider: string; sub: string }[] } = {}): Promise<string> {
  const id = randomUUID();
  await admin(async (c) => {
    await c.query(`insert into auth.users (id, aud, role, email) values ($1, 'authenticated', 'authenticated', $2)`, [id, o.email === undefined ? `${id}@test.local` : o.email]);
    for (const i of o.identities ?? []) {
      await c.query(`insert into auth.identities (id, user_id, provider, provider_id, identity_data) values (gen_random_uuid(), $1, $2, $3, '{}'::jsonb)`, [id, i.provider, i.sub]);
    }
  });
  created.push(id);
  return id;
}

async function dropAccount(uid: string): Promise<void> {
  await admin((c) => c.query(`delete from auth.users where id = $1`, [uid]));
}

const signup = (uid: string, nick: string) =>
  asUser(uid, (c) => c.query(`select public.complete_profile($1, 'kr', 'ko', 'beginner', '{}', '{}', '1995-05-05', 'undisclosed', 'ko', ${CONSENTS})`, [nick]));

// ── update_my_settings ──────────────────────────────────
test('설정 변경: 테마 · UI 언어 · 리그 비표시 · 관심사 · 알려 줄 것 · 수준을 바꾼다', async () => {
  const u = await makeUser();
  await asUser(u.id, (c) => c.query(`select public.update_my_settings($1::jsonb)`, [JSON.stringify({
    theme: 'dark', ui_language: 'ja', hide_from_league: true, interests: ['travel', 'food', 'music'], can_teach: ['slang'], level: 'intermediate_plus',
  })]));
  const r = await admin((c) => c.query(`select theme, ui_language, hide_from_league, interests, can_teach, level from public.profiles where id = $1`, [u.id]));
  assert.deepEqual(r.rows[0], { theme: 'dark', ui_language: 'ja', hide_from_league: true, interests: ['travel', 'food', 'music'], can_teach: ['slang'], level: 'intermediate_plus' });
});

test('설정 변경: 모국어를 바꾸면 배우는 언어는 반대로 자동 변경된다 (C9)', async () => {
  const u = await makeUser({ nativeLanguage: 'ko' });
  await asUser(u.id, (c) => c.query(`select public.update_my_settings('{"native_language":"ja"}'::jsonb)`));
  const r = await admin((c) => c.query(`select native_language, learning_language from public.profiles where id = $1`, [u.id]));
  assert.deepEqual(r.rows[0], { native_language: 'ja', learning_language: 'ko' });
});

test('설정 변경: 국적 · 생년월일 · 성별 · 닉네임 · 그룹은 바꿀 수 없다', async () => {
  const u = await makeUser();
  for (const patch of [{ country: 'jp' }, { birth_date: '2000-01-01' }, { gender: 'male' }, { nickname: 'newname' }, { cohort: 'adult' }, { learning_language: 'ko' }]) {
    await rejects(asUser(u.id, (c) => c.query(`select public.update_my_settings($1::jsonb)`, [JSON.stringify(patch)])), /naru:immutable_field/);
  }
  const r = await admin((c) => c.query(`select p.country, p.nickname, pp.birth_date::text as b from public.profiles p join public.private_profiles pp on pp.user_id = p.id where p.id = $1`, [u.id]));
  assert.equal(r.rows[0].country, 'kr');
  assert.equal(r.rows[0].nickname, u.nickname);
  assert.equal(r.rows[0].b, '1995-05-05');
});

test('설정 변경: 알 수 없는 키 · 잘못된 값은 거부, 거부되면 아무것도 바뀌지 않는다(원자성)', async () => {
  const u = await makeUser();
  await rejects(asUser(u.id, (c) => c.query(`select public.update_my_settings('{"theme":"neon"}'::jsonb)`)), /naru:invalid_setting/);
  await rejects(asUser(u.id, (c) => c.query(`select public.update_my_settings('{"is_demo":true}'::jsonb)`)), /naru:invalid_setting/);
  await rejects(asUser(u.id, (c) => c.query(`select public.update_my_settings('{"rp":999}'::jsonb)`)), /naru:invalid_setting/);
  await rejects(asUser(u.id, (c) => c.query(`select public.update_my_settings('{"status":"active"}'::jsonb)`)), /naru:invalid_setting/);
  await rejects(asUser(u.id, (c) => c.query(`select public.update_my_settings('{"theme":"dark","level":"god"}'::jsonb)`)), /naru:invalid_setting/);
  await rejects(asUser(u.id, (c) => c.query(`select public.update_my_settings('{"hide_from_league":"yes"}'::jsonb)`)), /naru:invalid_setting/);
  const r = await admin((c) => c.query(`select theme from public.profiles where id = $1`, [u.id]));
  assert.equal(r.rows[0].theme, 'system');
});

test('설정 변경: 로그인 · 프로필 · 계정 상태를 확인한다', async () => {
  await rejects(admin((c) => c.query(`select public.update_my_settings('{"theme":"dark"}'::jsonb)`)), /naru:not_authenticated|permission denied/);
  const noProfile = await newAuthUser();
  await rejects(asUser(noProfile, (c) => c.query(`select public.update_my_settings('{"theme":"dark"}'::jsonb)`)), /naru:account_not_active/);
  const banned = await makeUser({ status: 'banned' });
  await rejects(asUser(banned.id, (c) => c.query(`select public.update_my_settings('{"theme":"dark"}'::jsonb)`)), /naru:account_not_active/);
});

test('설정 변경: 관심사는 최대 개수와 항목 길이를 지킨다', async () => {
  const u = await makeUser();
  const many = Array.from({ length: 31 }, (_, i) => `t${i}`);
  await rejects(asUser(u.id, (c) => c.query(`select public.update_my_settings($1::jsonb)`, [JSON.stringify({ interests: many })])), /naru:invalid_setting/);
  await rejects(asUser(u.id, (c) => c.query(`select public.update_my_settings($1::jsonb)`, [JSON.stringify({ interests: ['x'.repeat(41)] })])), /naru:invalid_setting/);
});

// ── 재가입 차단: 이메일 + 소셜 sub, HMAC ─────────────────
test('재가입 차단: 이메일이 없고 identity도 없으면 가입 거절', async () => {
  const id = await newAuthUser({ email: null });
  await rejects(signup(id, 'noident1'), /naru:identity_unavailable/);
});

test('재가입 차단: 영구 정지 계정의 소셜 sub 해시가 등록되어, 다른 이메일로 같은 Apple 계정이 와도 막힌다', async () => {
  const sub = `apple.${randomUUID()}`;
  const email = `${randomUUID()}@privaterelay.test`;
  const old = await newAuthUser({ email, identities: [{ provider: 'apple', sub }] });
  await signup(old, 'olduser1');
  await admin((c) => c.query(`select public.naru_ban_identities($1, 'test')`, [old]));
  const hashes = await admin((c) => c.query(`select identity_hash from public.banned_identities where reason = 'test'`));
  assert.ok(hashes.rows.length >= 2, '이메일 해시 + provider sub 해시');
  await dropAccount(old);   // 재가입은 기존 계정이 탈퇴(삭제)된 뒤에 일어난다 — 해시만 남는다
  // 같은 Apple 계정(sub)이 이메일 없이(숨김) 다시 가입
  const again = await newAuthUser({ email: null, identities: [{ provider: 'apple', sub }] });
  await rejects(signup(again, 'olduser2'), /naru:banned_identity/);
  const unrelated = await newAuthUser({ email: `x.${email}` });   // 소셜 sub도 이메일도 다르면 통과한다
  await signup(unrelated, 'otherok1');
});

test('재가입 차단: 같은 이메일(대소문자 무시)은 막힌다', async () => {
  const email = `${randomUUID()}@Mail.Test`;
  const old = await newAuthUser({ email });
  await signup(old, 'mailban1');
  await admin((c) => c.query(`select public.naru_ban_identities($1, 'mail-test')`, [old]));
  const again = await newAuthUser({ email: email.toLowerCase().replace('mail.test', 'MAIL.test') });
  await rejects(signup(again, 'mailban2'), /naru:banned_identity/);
});

test('재가입 차단: 다른 provider의 같은 sub 문자열은 막히지 않는다 (provider 포함 해시)', async () => {
  const sub = randomUUID();
  const old = await newAuthUser({ identities: [{ provider: 'google', sub }] });
  await signup(old, 'provban1');
  await admin((c) => c.query(`select public.naru_ban_identities($1, 'prov')`, [old]));
  const other = await newAuthUser({ identities: [{ provider: 'apple', sub }] });
  await signup(other, 'provban2');
});

test('재가입 차단: 해시는 소금(HMAC)이라 평문 sha256 과 다르다 · 앱 역할은 소금도 해시도 못 읽는다', async () => {
  const email = `${randomUUID()}@salt.test`;
  const old = await newAuthUser({ email });
  await signup(old, 'saltuser1');
  await admin((c) => c.query(`select public.naru_ban_identities($1, 'salt')`, [old]));
  const plain = createHash('sha256').update(email.toLowerCase()).digest('hex');
  const r = await admin((c) => c.query(`select count(*)::int n from public.banned_identities where identity_hash = $1`, [plain]));
  assert.equal(r.rows[0].n, 0);
  const viewer = await makeUser();
  await rejects(asUser(viewer.id, (c) => c.query(`select * from public.naru_server_secrets`)), /permission denied/);
  await rejects(asUser(viewer.id, (c) => c.query(`select public.naru_ban_identities($1, 'x')`, [old])), /permission denied/);
  await rejects(asUser(viewer.id, (c) => c.query(`select public.naru_identity_hashes($1)`, [old])), /permission denied/);
});

test('재가입 차단: admin_decide(ban)이 이메일 + 소셜 해시를 모두 등록한다', async () => {
  const adm = await makeUser(); const rep = await makeUser();
  await admin((c) => c.query(`insert into public.user_roles (user_id, role) values ($1, 'admin')`, [adm.id]));
  const sub = randomUUID();
  const target = await newAuthUser({ identities: [{ provider: 'google', sub }] });
  await signup(target, 'banme001');
  const rid = (await asUser(rep.id, (c) => c.query(`select public.submit_report('user', $1, 'harassment', '') as r`, [target]))).rows[0].r;
  await asUser(adm.id, (c) => c.query(`select public.admin_decide($1, 'ban', 'x')`, [rid]));
  const n = await admin((c) => c.query(`select count(*)::int n from public.banned_identities where reason = 'harassment' and identity_hash = any(public.naru_identity_hashes($1))`, [target]));
  assert.equal(n.rows[0].n, 2);
  await dropAccount(target);
  const again = await newAuthUser({ email: null, identities: [{ provider: 'google', sub }] });
  await rejects(signup(again, 'banme002'), /naru:banned_identity/);
});

// ── 닉네임 중복 확인 (A-01, C10) ─────────────────────────
test('닉네임 중복 확인: 대소문자를 구분하지 않는다 · 로그인한 사용자만 부른다', async () => {
  const u = await makeUser();
  const fresh = await newAuthUser();
  const taken = await asUser(fresh, (c) => c.query(`select public.is_nickname_taken($1) as t`, [u.nickname.toUpperCase()]));
  assert.equal(taken.rows[0].t, true);
  const free = await asUser(fresh, (c) => c.query(`select public.is_nickname_taken($1) as t`, ['zz' + randomUUID().slice(0, 6)]));
  assert.equal(free.rows[0].t, false);
  await rejects(admin((c) => c.query(`set role anon; select public.is_nickname_taken('abc')`)), /permission denied/);
});
