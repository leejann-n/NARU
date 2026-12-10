// X-06 해석 보기: { message_id } → { text, cached, ai_generated: true }
// 이미 만들어 둔 번역(message_translations)은 다시 봐도 AI 사용량에 세지 않는다(AI4).
import { authenticate, claude, cors, json } from '../_shared/ai.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  const auth = await authenticate(req);
  if (auth instanceof Response) return auth;
  const { admin, uid } = auth;

  const { message_id } = await req.json().catch(() => ({}));
  if (typeof message_id !== 'string') return json({ error: 'invalid_input' }, 400);

  const { data: msg } = await admin.from('messages').select('id, user_a, user_b, body').eq('id', message_id).single();
  if (!msg || (msg.user_a !== uid && msg.user_b !== uid)) return json({ error: 'not_found' }, 404);   // 대화 당사자만
  const other = msg.user_a === uid ? msg.user_b : msg.user_a;
  const { data: can } = await admin.rpc('naru_can_interact', { a: uid, b: other });
  if (!can) return json({ error: 'cannot_interact' }, 403);

  const { data: me } = await admin.from('profiles').select('native_language').eq('id', uid).single();
  const target = me!.native_language as 'ko' | 'ja';

  const { data: cached } = await admin.from('message_translations').select('text').eq('message_id', message_id).eq('target_lang', target).maybeSingle();
  if (cached) {
    await admin.rpc('naru_ai_reserve', { p_user: uid, p_cached: true });   // 세지 않는다
    return json({ text: cached.text, cached: true, ai_generated: true });
  }

  const { data: ok } = await admin.rpc('naru_ai_reserve', { p_user: uid, p_cached: false });
  if (!ok) return json({ error: 'ai_limit' }, 429);
  let text: string;
  try {
    text = (await claude('너는 번역가다. 주어진 채팅 문장을 자연스러운 ' + (target === 'ko' ? '한국어' : '일본어') + '로 번역해 번역문만 출력한다. 연락처나 개인정보를 덧붙이지 않는다.', msg.body, 300)).trim();
  } catch (e) {
    const code = e instanceof Error ? e.message : 'ai_error';
    return json({ error: code }, code === 'ai_unavailable' ? 503 : 502);
  }
  await admin.from('message_translations').upsert({ message_id, target_lang: target, text, ai_generated: true });
  return json({ text, cached: false, ai_generated: true });
});
