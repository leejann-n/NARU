import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

// 클라이언트에는 anon(publishable) key만 둔다. service_role 키는 앱 코드에 절대 import하지 않는다 (CLAUDE.md 4장).
// 규칙이 걸린 쓰기는 전부 RPC(supabase.rpc)로만 한다 — 테이블 직접 INSERT/UPDATE/DELETE 권한은 서버가 주지 않는다.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

let client: SupabaseClient<Database> | null = null;

/** 지연 생성: 환경변수가 없어도(mock · 테스트) import만으로는 터지지 않는다. */
export function getSupabase(): SupabaseClient<Database> {
  if (client) return client;
  if (!url || !anonKey) {
    throw new Error('EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY 가 없습니다 (.env.example 참고, 로컬은 `npx supabase status`).');
  }
  client = createClient<Database>(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
  return client;
}

/** RPC 오류 메시지 'naru:<코드>' 에서 코드만 꺼낸다. 규칙 위반이 아니면 null. */
export function naruErrorCode(error: { message?: string } | null | undefined): string | null {
  const m = /naru:([a-z_]+)/.exec(error?.message ?? '');
  return m ? m[1]! : null;
}

export type { Database };
