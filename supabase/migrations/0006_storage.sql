-- Storage: recordings(비공개) · evidence(비공개, 관리자만) · content(공개 읽기). 실제 음성 파일은 저장소에 두지 않는다.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('recordings', 'recordings', false, 5242880, array['audio/mp4', 'audio/x-m4a', 'audio/aac']),
  ('evidence', 'evidence', false, 10485760, null),
  ('content', 'content', true, 5242880, null)
on conflict (id) do nothing;

-- 경로로 재생 권한을 묻는다 (naru_can_play_recording 과 같은 판정). recordings 테이블 RLS를 우회해야 하므로 security definer.
create function public.naru_can_play_path(p_path text) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select public.naru_can_play_recording(r.id) from public.recordings r where r.audio_path = p_path), false) $$;
grant execute on function public.naru_can_play_path(text) to authenticated;

-- 업로드: 본인 폴더({user_id}/…)에만
create policy recordings_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'recordings' and (storage.foldername(name))[1] = auth.uid()::text);
-- 읽기(서명 URL 생성 포함): 본인 폴더이거나, 재생 판정을 통과한 녹음
create policy recordings_read on storage.objects for select to authenticated
  using (bucket_id = 'recordings' and ((storage.foldername(name))[1] = auth.uid()::text or public.naru_can_play_path(name)));
create policy recordings_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'recordings' and (storage.foldername(name))[1] = auth.uid()::text);
-- 증거: 관리자만 읽기
create policy evidence_admin_read on storage.objects for select to authenticated
  using (bucket_id = 'evidence' and public.naru_is_admin());
-- 콘텐츠: 누구나 읽기 (공개 버킷)
create policy content_public_read on storage.objects for select to anon, authenticated using (bucket_id = 'content');
