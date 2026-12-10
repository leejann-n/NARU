// S-04 계정 삭제: 본인 JWT → (a) 음성 파일 삭제 (b) 증거 보관소는 보존(사본 전이면 먼저 복사) (c) 영구 정지는 banned_identities 유지 (d) auth 사용자 삭제(cascade).
// 서비스 키(SUPABASE_SERVICE_ROLE_KEY)는 Edge Function 환경변수로만 쓴다. DB 쪽 판정은 naru_prepare_account_deletion.
import { authenticate, cors, json } from '../_shared/ai.ts';
import { copyEvidence } from '../_shared/evidence.ts';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  const auth = await authenticate(req);
  if (auth instanceof Response) return auth;
  const { admin, uid } = auth;

  const { data: prep, error: prepError } = await admin.rpc('naru_prepare_account_deletion', { p_user: uid });
  if (prepError || !prep) return json({ error: 'prepare_failed' }, 500);
  const info = prep as { banned: boolean; paths: string[]; uncopied_evidence_paths: string[] };

  // 증거가 걸린 원본은 사본이 만들어진 뒤에만 지운다. 복사에 실패하면 아무것도 지우지 않고 멈춘다(재시도 가능).
  if (info.uncopied_evidence_paths.length > 0) {
    const failed = await copyEvidence(admin, info.uncopied_evidence_paths);
    if (failed > 0) return json({ error: 'evidence_copy_failed' }, 502);
  }

  // 행 없는 고아 파일까지 지우려고 본인 폴더를 목록으로도 모은다.
  const paths = new Set<string>(info.paths);
  const { data: listed } = await admin.storage.from('recordings').list(uid, { limit: 1000 });
  for (const f of listed ?? []) paths.add(`${uid}/${f.name}`);
  if (paths.size > 0) {
    const { error } = await admin.storage.from('recordings').remove([...paths]);
    if (error) return json({ error: 'storage_delete_failed' }, 502);
  }

  const { error: delError } = await admin.auth.admin.deleteUser(uid);   // profiles 이하 전부 cascade, evidence_holds · banned_identities 는 FK 없이 남는다
  if (delError) return json({ error: 'auth_delete_failed' }, 502);
  return json({ ok: true });
});
