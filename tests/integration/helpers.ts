import pg from 'pg';
import { randomUUID } from 'node:crypto';

export const DB_URL = process.env.NARU_DB_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';

export async function connect(): Promise<pg.Client> {
  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  return c;
}

/** postgres(슈퍼유저)로 실행. 내부 함수 호출 · 시드 · 검증용. */
export async function admin<T>(fn: (c: pg.Client) => Promise<T>): Promise<T> {
  const c = await connect();
  try {
    return await fn(c);
  } finally {
    await c.end();
  }
}

/** authenticated 역할 + JWT sub = uid 로 한 트랜잭션 실행. 예외면 롤백하고 다시 던진다. */
export async function asUser<T>(uid: string, fn: (c: pg.Client) => Promise<T>): Promise<T> {
  const c = await connect();
  try {
    await c.query('begin');
    await c.query('set local role authenticated');
    await c.query(`select set_config('request.jwt.claims', $1, true), set_config('request.jwt.claim.sub', $2, true)`, [
      JSON.stringify({ sub: uid, role: 'authenticated' }), uid,
    ]);
    const r = await fn(c);
    await c.query('commit');
    return r;
  } catch (e) {
    await c.query('rollback').catch(() => {});
    throw e;
  } finally {
    await c.end();
  }
}

export async function asAnon<T>(fn: (c: pg.Client) => Promise<T>): Promise<T> {
  const c = await connect();
  try {
    await c.query('begin');
    await c.query('set local role anon');
    const r = await fn(c);
    await c.query('commit');
    return r;
  } catch (e) {
    await c.query('rollback').catch(() => {});
    throw e;
  } finally {
    await c.end();
  }
}

export type TestUser = { id: string; nickname: string };
export type UserOpts = {
  country?: 'KR' | 'JP'; cohort?: 'minor' | 'adult'; status?: 'active' | 'restricted' | 'suspended' | 'banned';
  nativeLanguage?: 'ko' | 'ja'; isDemo?: boolean;
};
const created: string[] = [];

export async function makeUser(o: UserOpts = {}): Promise<TestUser> {
  const country = o.country ?? 'KR';
  const cohort = o.cohort ?? 'adult';
  const native = o.nativeLanguage ?? (country === 'KR' ? 'ko' : 'ja');
  const learning = native === 'ko' ? 'ja' : 'ko';
  const id = randomUUID();
  const nickname = `t${id.replace(/-/g, '').slice(0, 10)}`;
  const birth = cohort === 'adult' ? '1995-05-05' : '2012-05-05';
  await admin(async (c) => {
    await c.query(`insert into auth.users (id, aud, role, email) values ($1, 'authenticated', 'authenticated', $2)`, [id, `${nickname}@test.local`]);
    await c.query(
      `insert into public.profiles (id, nickname, country, native_language, learning_language, level, status, is_demo)
       values ($1, $2, $3, $4, $5, 'beginner', $6, $7)`,
      [id, nickname, country.toLowerCase(), native, learning, o.status ?? 'active', o.isDemo ?? false],
    );
    await c.query(`insert into public.private_profiles (user_id, birth_date, gender, cohort) values ($1, $2, 'undisclosed', $3)`, [id, birth, cohort]);
  });
  created.push(id);
  return { id, nickname };
}

export async function cleanup(): Promise<void> {
  if (!created.length) return;
  const ids = created.splice(0);
  await admin(async (c) => {
    await c.query(`delete from public.evidence_holds where report_id in (select id from public.reports where reporter_id = any($1) or target_user_id = any($1))`, [ids]);
    await c.query(`delete from auth.users where id = any($1)`, [ids]);
  });
}

export async function give(userId: string, currency: 'token' | 'xp' | 'rp', amount: number, reason = 'test_seed', dayOffset = 0): Promise<void> {
  await admin((c) => c.query(`insert into public.ledger (user_id, currency, amount, reason, target_id, kst_date) values ($1, $2, $3, $4, $5, public.naru_kst_today() + $6::int)`,
    [userId, currency, amount, reason, randomUUID(), dayOffset]));
}

export async function rejects(p: Promise<unknown>, re: RegExp): Promise<void> {
  try {
    await p;
  } catch (e) {
    const msg = String((e as Error).message);
    if (!re.test(msg)) throw new Error(`예외 메시지가 ${re} 와 다름: ${msg}`);
    return;
  }
  throw new Error(`예외가 나야 하는데 성공했다 (${re})`);
}
