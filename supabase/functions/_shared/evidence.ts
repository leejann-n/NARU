// 증거 음성 사본(M5): recordings 버킷 원본 → evidence 버킷. 사본 경로는 `{hold_id}.m4a`.
import type { SupabaseClient } from 'jsr:@supabase/supabase-js@2';

/** 사본이 없는 증거를 복사한다. sourcePaths 를 주면 그 원본만. 실패한 개수를 돌려준다. */
export async function copyEvidence(admin: SupabaseClient, sourcePaths?: string[]): Promise<number> {
  const { data, error } = await admin.rpc('naru_pending_evidence_copies');
  if (error) return 1;
  let failed = 0;
  for (const row of (data ?? []) as { hold_id: string; source_path: string }[]) {
    if (sourcePaths && !sourcePaths.includes(row.source_path)) continue;
    const dest = `${row.hold_id}.m4a`;
    const dl = await admin.storage.from('recordings').download(row.source_path);
    if (dl.error || !dl.data) { failed++; continue; }
    const up = await admin.storage.from('evidence').upload(dest, dl.data, { contentType: 'audio/mp4', upsert: true });
    if (up.error) { failed++; continue; }
    const { error: setError } = await admin.rpc('naru_set_evidence_copy', { p_hold: row.hold_id, p_path: dest });
    if (setError) failed++;
  }
  return failed;
}
