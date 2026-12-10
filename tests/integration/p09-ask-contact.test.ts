import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { asUser, cleanup, makeUser, rejects } from './helpers';

// P09 안전 리뷰 M1: 질문·답변도 채팅과 같은 연락처 규칙(미성년 차단 C6 · X7)을 지킨다.
after(cleanup);

test('미성년은 연락처가 든 질문을 올릴 수 없고, 평범한 질문은 올릴 수 있다', async () => {
  const minor = await makeUser({ cohort: 'minor', nativeLanguage: 'ko' });
  await rejects(asUser(minor.id, (c) => c.query(`select public.ask_natives('카톡 abc123 로 연락줘', 'ja')`)), /naru:contact_blocked/);
  await rejects(asUser(minor.id, (c) => c.query(`select public.ask_natives('010-1234-5678', 'ja')`)), /naru:contact_blocked/);
  const ok = await asUser(minor.id, (c) => c.query(`select public.ask_natives('この言い方は自然ですか？', 'ja') as id`));
  assert.ok(ok.rows[0].id);
});

test('성인은 질문에 연락처가 있어도 서버가 막지 않는다(경고는 화면)', async () => {
  const adult = await makeUser({ cohort: 'adult', nativeLanguage: 'ko' });
  const r = await asUser(adult.id, (c) => c.query(`select public.ask_natives('line id abc123', 'ja') as id`));
  assert.ok(r.rows[0].id);
});

test('미성년은 연락처가 든 답변도 올릴 수 없다', async () => {
  const asker = await makeUser({ cohort: 'minor', nativeLanguage: 'ko' });
  const native = await makeUser({ cohort: 'minor', nativeLanguage: 'ja' });
  const mid = await asUser(asker.id, (c) => c.query(`select public.ask_natives('自然ですか？', 'ja') as id`)).then((r) => r.rows[0].id as string);
  await rejects(asUser(native.id, (c) => c.query(`select public.submit_mission_answer($1, 'native', '20s', 'インスタ @abc.def', '')`, [mid])), /naru:contact_blocked/);
  const ok = await asUser(native.id, (c) => c.query(`select public.submit_mission_answer($1, 'native', '20s', 'とても自然ですよ。', '') as r`, [mid]));
  assert.ok(ok.rows[0].r.answer_id);
});
