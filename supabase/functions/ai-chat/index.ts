// X-07 AI 캐릭터 대화: { character_id, text } → { reply, translation, correction?, ai_generated: true }
// 순서: 인증 → 활성 계정 → 사용량 예약(일 60건, 서버가 센다) → Claude → 대화 기록(30일 뒤 삭제) 저장.
import { authenticate, claude, cors, json, parseJson, safetyPrompt, type Cohort } from '../_shared/ai.ts';

interface Out { reply: string; translation: string; correction?: { original: string; better: string; why: string } }

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  const auth = await authenticate(req);
  if (auth instanceof Response) return auth;
  const { admin, uid } = auth;

  const { character_id, text } = await req.json().catch(() => ({}));
  if (typeof character_id !== 'string' || typeof text !== 'string' || !text.trim() || text.length > 500) return json({ error: 'invalid_input' }, 400);

  const { data: me } = await admin.from('profiles').select('status, native_language, learning_language').eq('id', uid).single();
  const { data: priv } = await admin.from('private_profiles').select('cohort').eq('user_id', uid).single();
  if (!me || !priv || !['active', 'restricted'].includes(me.status)) return json({ error: 'account_inactive' }, 403);
  const cohort = priv.cohort as Cohort;

  const { data: ch } = await admin.from('ai_characters').select('id, name, language, persona, cohort_variant').eq('id', character_id).single();
  // 캐릭터는 내가 배우는 언어이고, 내 그룹에 허용된 것만(미성년은 minor/all)
  if (!ch || ch.language !== me.learning_language || (cohort === 'minor' ? ch.cohort_variant === 'adult' : ch.cohort_variant === 'minor')) return json({ error: 'not_allowed' }, 403);

  const { data: ok } = await admin.rpc('naru_ai_reserve', { p_user: uid, p_cached: false });
  if (!ok) return json({ error: 'ai_limit' }, 429);

  const system = `${safetyPrompt(cohort)}\n캐릭터: ${ch.name}. ${ch.persona}\n` +
    `사용자는 ${me.native_language === 'ko' ? '한국어' : '일본어'}가 모국어이고 ${ch.language === 'ko' ? '한국어' : '일본어'}를 배우는 중이다. 너는 ${ch.language === 'ko' ? '한국어' : '일본어'}로 답한다.\n` +
    '반드시 JSON 한 개만 출력한다: {"reply": 캐릭터의 답, "translation": 사용자 모국어 번역, "correction": 사용자 문장이 어색할 때만 {"original","better","why"(모국어 설명)}}';
  let out: Out;
  try {
    out = parseJson<Out>(await claude(system, text.trim()));
  } catch (e) {
    const code = e instanceof Error ? e.message : 'ai_error';
    return json({ error: code }, code === 'ai_unavailable' ? 503 : 502);
  }

  await admin.from('ai_messages').insert([
    { user_id: uid, character_id, role: 'user', body: text.trim(), ai_generated: false },
    { user_id: uid, character_id, role: 'assistant', body: out.reply, correction: out.correction ?? null, ai_generated: true },
  ]);
  return json({ reply: out.reply, translation: out.translation, correction: out.correction, ai_generated: true });
});
