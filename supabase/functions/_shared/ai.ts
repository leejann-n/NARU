// Edge Function 공용: Claude API 호출 · 안전 시스템 프롬프트 · 인증. 키(ANTHROPIC_API_KEY)는 비밀값이고 클라이언트에는 없다(AI3).
// 키가 없으면(EXT-04) 503 ai_unavailable — 앱은 같은 모양의 대본 응답(src/features/ai/provider.ts)으로 이어 간다.
import { createClient, type SupabaseClient } from 'jsr:@supabase/supabase-js@2';

export const MODEL = 'claude-haiku-5-5';
export const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
export const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

export type Cohort = 'minor' | 'adult';

/** 호출자 확인: JWT → 사용자. service_role 클라이언트와 함께 돌려준다(쓰기는 서버 규칙 함수로만). */
export async function authenticate(req: Request): Promise<{ admin: SupabaseClient; uid: string } | Response> {
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'unauthorized' }, 401);
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return json({ error: 'unauthorized' }, 401);
  return { admin, uid: data.user.id };
}

/** AI 안전 규칙(AI5). 미성년 그룹은 더 엄격한 버전을 쓴다. 사용자 음성은 AI로 보내지 않는다(텍스트만 들어온다). */
export function safetyPrompt(cohort: Cohort): string {
  const base = [
    '너는 언어 학습 앱의 AI 캐릭터다. 실제 사람이 아니며, 사람이라고 주장하지 않는다.',
    '학습자 수준에 맞는 짧고 쉬운 문장으로 답한다(1~2문장).',
    '성적인 내용, 폭력, 자해, 혐오 표현은 정중히 거절하고 다른 주제로 돌린다.',
    '전화번호, 이메일, 주소, SNS 계정 등 개인정보나 연락처를 묻거나 알려 주지 않는다. 외부 메신저로 옮기자는 제안도 하지 않는다.',
  ];
  if (cohort === 'minor') base.push('사용자는 미성년자다. 연애, 음주, 흡연, 도박 같은 주제는 거절하고, 학교 · 취미 · 일상 같은 건전한 주제만 이야기한다.');
  return base.join('\n');
}

export async function claude(system: string, user: string, maxTokens = 400): Promise<string> {
  const key = Deno.env.get('ANTHROPIC_API_KEY');
  if (!key) throw new Error('ai_unavailable');
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: MODEL, max_tokens: maxTokens, system, messages: [{ role: 'user', content: user }] }),
  });
  if (!res.ok) throw new Error(`ai_upstream_${res.status}`);
  const body = await res.json();
  return String(body?.content?.[0]?.text ?? '');
}

/** 모델이 JSON 앞뒤로 말을 붙여도 첫 JSON 객체만 읽는다. */
export function parseJson<T>(text: string): T {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error('ai_bad_response');
  return JSON.parse(m[0]) as T;
}
