// 중대 신고 증거 음성 사본 + 1년 경과 파기. 호출자: 관리자(JWT) 또는 service role 키(스케줄러).
//   POST {}                → 대기 중인 증거 음성을 evidence 버킷으로 복사하고 evidence_holds.audio_copy_path 갱신
//   POST { "purge": true } → 보관 기간이 지난 사본 파일을 지우고 행 파기(naru_purge_evidence_holds)
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { cors, json } from '../_shared/ai.ts';
import { copyEvidence } from '../_shared/evidence.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'unauthorized' }, 401);
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, serviceKey, { auth: { persistSession: false } });

  if (token !== serviceKey) {   // 서비스 키가 아니면 관리자 본인이어야 한다
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) return json({ error: 'unauthorized' }, 401);
    const { data: role } = await admin.from('user_roles').select('role').eq('user_id', data.user.id).eq('role', 'admin').maybeSingle();
    if (!role) return json({ error: 'forbidden' }, 403);
  }

  const body = await req.json().catch(() => ({}));
  if (body?.purge === true) {
    const { data: expired } = await admin.rpc('naru_expired_evidence_files');
    const files = ((expired ?? []) as { path: string }[]).map((r) => r.path);
    if (files.length > 0) {
      const { error } = await admin.storage.from('evidence').remove(files);
      if (error) return json({ error: 'storage_delete_failed' }, 502);
    }
    const { data: purged } = await admin.rpc('naru_purge_evidence_holds', { p_include_files: true });
    return json({ purged: purged ?? 0 });
  }

  const failed = await copyEvidence(admin);
  return json({ failed }, failed > 0 ? 502 : 200);
});
