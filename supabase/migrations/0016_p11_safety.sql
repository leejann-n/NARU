-- P11 서버 이월: M4 신고자 남용 제한 · 평가/신조어 숨김 · 계정 삭제 준비(delete-account) · 증거 사본(copy-evidence) · 증거 1년 파기.
-- Storage 파일 복사/삭제는 SQL로 못 하므로(storage.objects 직접 삭제 차단) Edge Function(service role)이 하고, 이 파일은 DB 쪽 판정만 만든다.

-- ── 상수 (RULES M4 · src/core/constants.ts FALSE_REPORT_LIMIT · REPORTER_RESTRICT_DAYS) ──
create function public.naru_const_false_report_limit() returns int language sql immutable as $$ select 3 $$;
create function public.naru_const_reporter_restrict_days() returns int language sql immutable as $$ select 30 $$;
create function public.naru_const_evidence_retention_days() returns int language sql immutable as $$ select 365 $$;
revoke all on function public.naru_const_false_report_limit(), public.naru_const_reporter_restrict_days(), public.naru_const_evidence_retention_days() from public, anon, authenticated;

-- ── 평가 코멘트 · 신조어 숨김 열 ──
alter table public.evaluations add column hidden boolean not null default false;
alter table public.slang_terms add column hidden boolean not null default false;
drop policy evaluations_party on public.evaluations;
create policy evaluations_party on public.evaluations for select to authenticated using (
  not hidden and (evaluator_id = auth.uid() or exists (select 1 from public.recordings r where r.id = recording_id and r.owner_id = auth.uid())));
drop policy slang_read on public.slang_terms;
create policy slang_read on public.slang_terms for select to authenticated using (not hidden);

-- ── 증거 보관소: 원본 경로와 evidence 버킷 사본 경로를 분리 ──
alter table public.evidence_holds add column audio_source_path text;
update public.evidence_holds set audio_source_path = audio_copy_path, audio_copy_path = null where audio_copy_path is not null;   -- 지금까지의 값은 원본 경로였다

-- ── M4: 허위 신고(= 관리자 'dismiss' 기각) 3회 이상이고 마지막 기각이 30일 안이면 신고 불가 ──
create function public.naru_reporter_restricted(p_user uuid) returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(count(*) >= public.naru_const_false_report_limit()
    and max(coalesce((select max(a.created_at) from public.moderation_actions a where a.report_id = r.id and a.action = 'dismiss'), r.created_at))
        > now() - make_interval(days => public.naru_const_reporter_restrict_days()), false)
  from public.reports r where r.reporter_id = p_user and r.status = 'dismissed' $$;
revoke execute on function public.naru_reporter_restricted(uuid) from public, anon, authenticated;

-- ── 신고 자동 조치: 평가 코멘트 · 답변 숨김 + snapshot 확대 + 사본 경로는 Edge Function 이 채운다 ──
create or replace function public.naru_apply_report_actions(p_target uuid, p_now timestamptz default now()) returns void
language plpgsql security definer set search_path = public as $$
declare crit int; norm int; cur text; r record;
begin
  select status into cur from public.profiles where id = p_target for update;
  if not found then return; end if;
  select count(distinct reporter_id) into crit from public.reports where target_user_id = p_target and severity = 'critical' and status = 'open';
  select count(distinct reporter_id) into norm from public.reports where target_user_id = p_target and severity in ('high', 'normal') and status = 'open'
    and created_at > p_now - make_interval(days => public.naru_const_normal_restrict_window_days());
  if crit >= 1 then
    update public.recordings set status = 'hidden' where owner_id = p_target and id::text in (select target_id from public.reports where target_user_id = p_target and severity = 'critical' and target_type = 'recording' and status = 'open');
    update public.messages set hidden = true where sender_id = p_target and id::text in (select target_id from public.reports where target_user_id = p_target and severity = 'critical' and target_type = 'message' and status = 'open');
    update public.mission_answers set status = 'hidden' where author_id = p_target and id::text in (select target_id from public.reports where target_user_id = p_target and severity = 'critical' and target_type = 'answer' and status = 'open');
    update public.evaluations set hidden = true where evaluator_id = p_target and id::text in (select target_id from public.reports where target_user_id = p_target and severity = 'critical' and target_type = 'evaluation' and status = 'open');
    for r in select distinct reporter_id from public.reports where target_user_id = p_target and severity = 'critical' and status = 'open' loop
      insert into public.blocks (blocker_id, blocked_id) values (r.reporter_id, p_target) on conflict do nothing;
    end loop;
    for r in select rp.id, rp.target_type, rp.target_id, rp.reason, rp.created_at from public.reports rp
             where rp.target_user_id = p_target and rp.severity = 'critical' and rp.status = 'open'
               and not exists (select 1 from public.evidence_holds eh where eh.report_id = rp.id) loop
      insert into public.evidence_holds (report_id, snapshot, audio_source_path, retain_until)
      select r.id,
             jsonb_build_object('target_type', r.target_type, 'target_id', r.target_id, 'reason', r.reason, 'reported_at', r.created_at,
               'recording', (select to_jsonb(rec) from public.recordings rec where r.target_type = 'recording' and rec.id::text = r.target_id),
               'message', (select to_jsonb(m) from public.messages m where r.target_type = 'message' and m.id::text = r.target_id),
               'answer', (select to_jsonb(a) from public.mission_answers a where r.target_type = 'answer' and a.id::text = r.target_id),
               'evaluation', (select to_jsonb(e) from public.evaluations e where r.target_type = 'evaluation' and e.id::text = r.target_id)),
             (select audio_path from public.recordings rec where r.target_type = 'recording' and rec.id::text = r.target_id),
             now() + make_interval(days => public.naru_const_evidence_retention_days());
    end loop;
    if crit >= public.naru_const_critical_suspend_reporters() then
      if cur in ('active', 'restricted') then update public.profiles set status = 'suspended', suspended_until = null where id = p_target; end if;
    elsif cur = 'active' then
      update public.profiles set status = 'restricted' where id = p_target;
    end if;
  elsif norm >= public.naru_const_normal_restrict_reporters() and cur = 'active' then
    update public.profiles set status = 'restricted' where id = p_target;
  end if;
end $$;

-- ── submit_report: M4 검사 + 신조어(작성자 없음) 중대 신고는 바로 숨김 + 증거 ──
create or replace function public.submit_report(p_target_type text, p_target_id text, p_reason text, p_detail text) returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); tu uuid; sev text := public.naru_report_severity(p_reason); rid uuid;
begin
  perform public.naru_assert_active();
  if public.naru_reporter_restricted(uid) then raise exception 'naru:reporter_restricted' using errcode = 'P0001'; end if;
  if sev is null or p_target_type not in ('user', 'message', 'recording', 'evaluation', 'answer', 'slang') then raise exception 'naru:invalid_report' using errcode = 'P0001'; end if;
  -- 신고는 그룹과 상관없이 가능해야 한다(미성년이 성인을 신고할 수 있어야 함) — naru_can_interact 를 쓰지 않는다.
  tu := case p_target_type
    when 'user' then (select id from public.profiles where id::text = p_target_id)
    when 'message' then (select sender_id from public.messages where id::text = p_target_id and (user_a = uid or user_b = uid))
    when 'recording' then (select owner_id from public.recordings where id::text = p_target_id)
    when 'evaluation' then (select evaluator_id from public.evaluations where id::text = p_target_id)
    when 'answer' then (select author_id from public.mission_answers where id::text = p_target_id)
    else null end;
  if p_target_type <> 'slang' and tu is null then raise exception 'naru:not_found' using errcode = 'P0001'; end if;
  if tu = uid then raise exception 'naru:invalid_target' using errcode = 'P0001'; end if;
  insert into public.reports (reporter_id, target_type, target_id, target_user_id, reason, severity, detail) values (uid, p_target_type, p_target_id, tu, p_reason, sev, coalesce(p_detail, '')) returning id into rid;
  if tu is not null then
    perform public.naru_apply_report_actions(tu);
  elsif p_target_type = 'slang' and sev = 'critical' and exists (select 1 from public.slang_terms where id::text = p_target_id) then
    update public.slang_terms set hidden = true where id::text = p_target_id;
    insert into public.evidence_holds (report_id, snapshot, retain_until)
    select rid, jsonb_build_object('target_type', 'slang', 'target_id', p_target_id, 'reason', p_reason, 'reported_at', now(), 'slang', to_jsonb(s)),
           now() + make_interval(days => public.naru_const_evidence_retention_days())
    from public.slang_terms s where s.id::text = p_target_id;
  end if;
  return rid;
end $$;

-- ── admin_decide: 평가 · 답변 · 신조어 복원, 작성자 없는 신조어 신고 처리, 사건 종결 시 증거 보관 1년 기산 ──
create or replace function public.admin_decide(p_report uuid, p_action text, p_note text) returns jsonb language plpgsql security definer set search_path = public as $$
declare rep record;
begin
  perform public.naru_assert_active();
  if not public.naru_is_admin() then raise exception 'naru:not_admin' using errcode = 'P0001'; end if;
  if p_action not in ('dismiss', 'warn', 'suspend_7d', 'suspend_30d', 'ban') then raise exception 'naru:invalid_action' using errcode = 'P0001'; end if;
  select * into rep from public.reports where id = p_report and status = 'open' for update;
  if not found or (rep.target_user_id is null and rep.target_type <> 'slang') then raise exception 'naru:not_found' using errcode = 'P0001'; end if;
  update public.evidence_holds set retain_until = now() + make_interval(days => public.naru_const_evidence_retention_days()) where report_id = p_report;   -- M5: 사건 종결 후 1년
  if rep.target_user_id is null then   -- 신조어: 작성자가 없으므로 제재 대상 없음. 기각이면 복원, 아니면 숨김 유지.
    update public.reports set status = case when p_action = 'dismiss' then 'dismissed' else 'actioned' end where id = p_report;
    if p_action = 'dismiss' then
      if not exists (select 1 from public.reports where target_id = rep.target_id and status = 'open' and severity = 'critical') then
        update public.slang_terms set hidden = false where id::text = rep.target_id;
      end if;
    end if;
    return jsonb_build_object('ok', true);
  end if;
  insert into public.moderation_actions (admin_id, target_user_id, report_id, action, note) values (auth.uid(), rep.target_user_id, p_report, p_action, p_note);
  if p_action = 'dismiss' then
    update public.reports set status = 'dismissed' where id = p_report;
    if not exists (select 1 from public.reports where target_id = rep.target_id and status = 'open' and severity = 'critical') then   -- 다른 중대 신고가 열려 있으면 숨김 유지
      update public.recordings set status = case when eval_count > 0 then 'evaluated' else 'pending' end where status = 'hidden' and id::text = rep.target_id and rep.target_type = 'recording';
      update public.messages set hidden = false where id::text = rep.target_id and rep.target_type = 'message';
      update public.evaluations set hidden = false where id::text = rep.target_id and rep.target_type = 'evaluation';
      update public.mission_answers set status = 'published' where id::text = rep.target_id and rep.target_type = 'answer' and status = 'hidden';
    end if;
    -- 다른 신고 · 관리자 정지가 남아 있으면 상태를 풀지 않는다
    if not exists (select 1 from public.reports where target_user_id = rep.target_user_id and status = 'open')
       and not exists (select 1 from public.moderation_actions where target_user_id = rep.target_user_id and action in ('suspend_7d', 'suspend_30d', 'ban')) then
      update public.profiles set status = 'active', suspended_until = null where id = rep.target_user_id and status in ('restricted', 'suspended');
    end if;
  else
    update public.reports set status = 'actioned' where id = p_report;
    if rep.target_type in ('evaluation', 'answer') then   -- RP 표: 신고로 삭제 확정 −10 (target = report_id)
      perform public.grant_reward(rep.target_user_id, 'rp', -10, 'report_confirmed', p_report::text);
    end if;
    if p_action = 'suspend_7d' then update public.profiles set status = 'suspended', suspended_until = now() + interval '7 days' where id = rep.target_user_id;
    elsif p_action = 'suspend_30d' then update public.profiles set status = 'suspended', suspended_until = now() + interval '30 days' where id = rep.target_user_id;
    elsif p_action = 'ban' then
      update public.profiles set status = 'banned', suspended_until = null where id = rep.target_user_id;
      update public.recordings set status = 'hidden' where owner_id = rep.target_user_id;
      update public.mission_answers set status = 'hidden' where author_id = rep.target_user_id;
      update public.messages set hidden = true where sender_id = rep.target_user_id;
      perform public.naru_ban_identities(rep.target_user_id, rep.reason);   -- 재가입 차단: 이메일 + 소셜 sub 해시
    end if;
  end if;
  perform public.naru_notify(rep.target_user_id, 'moderation_notice', jsonb_build_object('action', p_action));
  return jsonb_build_object('ok', true);
end $$;

-- ── 계정 삭제 준비 (Edge Function delete-account, service role) ──
-- paths: 삭제할 음성 경로 전부 / uncopied_evidence_paths: 증거 사본이 아직 없는 원본(먼저 copy-evidence 로 복사해야 함) / banned: 영구 정지 여부.
-- 영구 정지 계정은 banned_identities 를 확실히 남긴다(auth 삭제 후에도 재가입 차단). evidence_holds 는 FK 가 없어 auth 삭제(cascade)에도 남는다(M5).
create function public.naru_prepare_account_deletion(p_user uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare is_banned boolean;
begin
  select status = 'banned' into is_banned from public.profiles where id = p_user;
  if is_banned is null then is_banned := false; end if;
  if is_banned then perform public.naru_ban_identities(p_user, 'banned_account_deleted'); end if;
  return jsonb_build_object(
    'banned', is_banned,
    'paths', (select coalesce(jsonb_agg(r.audio_path), '[]') from public.recordings r where r.owner_id = p_user),
    'uncopied_evidence_paths', (select coalesce(jsonb_agg(distinct eh.audio_source_path), '[]') from public.evidence_holds eh
      where eh.audio_copy_path is null and eh.audio_source_path in (select audio_path from public.recordings where owner_id = p_user)));
end $$;

-- ── 증거 사본 (Edge Function copy-evidence, service role) ──
create function public.naru_pending_evidence_copies() returns table (hold_id uuid, source_path text)
language sql stable security definer set search_path = public as $$
  select id, audio_source_path from public.evidence_holds where audio_source_path is not null and audio_copy_path is null order by created_at $$;
create function public.naru_set_evidence_copy(p_hold uuid, p_path text) returns void language sql security definer set search_path = public as $$
  update public.evidence_holds set audio_copy_path = p_path where id = p_hold $$;

-- ── 증거 1년 파기 ──
-- p_include_files = false(cron): 사본 파일이 없는 만료 행만 지운다. true(Edge Function 이 파일을 지운 뒤): 만료 행 전부.
create function public.naru_purge_evidence_holds(p_include_files boolean default false) returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from public.evidence_holds where retain_until < now() and (p_include_files or audio_copy_path is null);
  get diagnostics n = row_count;
  return n;
end $$;
create function public.naru_expired_evidence_files() returns table (hold_id uuid, path text)
language sql stable security definer set search_path = public as $$
  select id, audio_copy_path from public.evidence_holds where retain_until < now() and audio_copy_path is not null $$;

revoke execute on function public.naru_prepare_account_deletion(uuid), public.naru_pending_evidence_copies(), public.naru_set_evidence_copy(uuid, text),
  public.naru_purge_evidence_holds(boolean), public.naru_expired_evidence_files() from public, anon, authenticated;

select cron.schedule('naru-purge-evidence-holds', '30 15 * * *', 'select public.naru_purge_evidence_holds(false)');
