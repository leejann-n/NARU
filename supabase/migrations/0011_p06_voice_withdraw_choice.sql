-- P06 후속: 음성 동의를 철회할 때 녹음을 어떻게 할지 고른다.
--  'delete'       → 내 녹음을 모두 지운다(증거 보존이 걸린 것은 지울 수 없어 비공개로 돌린다). 파일 경로를 돌려줘 클라이언트가 Storage에서 지운다.
--  'keep_private' → 녹음은 남기되 본인만 재생하고 새 평가는 받지 않는다(owner_only).
alter table public.recordings add column owner_only boolean not null default false;

drop function public.withdraw_consent(text);
create function public.withdraw_consent(p_kind text, p_recordings text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); paths jsonb := '[]'::jsonb;
begin
  perform public.naru_assert_active('any');   -- 철회권은 계정 상태와 무관 (K4)
  if p_kind in ('terms', 'privacy', 'overseas_transfer', 'age14') then raise exception 'naru:required_consent' using errcode = 'P0001'; end if;
  if p_kind = 'voice' and (p_recordings is null or p_recordings not in ('delete', 'keep_private')) then
    raise exception 'naru:recordings_choice_required' using errcode = 'P0001';   -- 철회할 때 녹음을 어떻게 할지 반드시 고른다
  end if;
  update public.consents set withdrawn_at = now() where user_id = uid and kind = p_kind and withdrawn_at is null;
  if p_kind = 'voice' then
    if p_recordings = 'delete' then
      with held as (
        select r.id from public.recordings r
        where r.owner_id = uid and exists (select 1 from public.reports rp join public.evidence_holds eh on eh.report_id = rp.id where rp.target_type = 'recording' and rp.target_id = r.id::text)
      ), gone as (
        delete from public.recordings r where r.owner_id = uid and r.id not in (select id from held) returning r.audio_path
      )
      select coalesce(jsonb_agg(audio_path), '[]'::jsonb) into paths from gone;
      update public.recordings set owner_only = true where owner_id = uid;   -- 증거 보존으로 남은 것은 비공개
    else
      update public.recordings set owner_only = true where owner_id = uid;
    end if;
  end if;
  return jsonb_build_object('deleted_paths', paths);
end $$;
revoke all on function public.withdraw_consent(text, text) from public, anon;
grant execute on function public.withdraw_consent(text, text) to authenticated;

-- 비공개 전환된 녹음: 본인만 재생(V4), 새 평가 · 평가 대기열 제외.
create or replace function public.naru_can_play_recording(p_recording uuid) returns boolean language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); rec record; me record;
begin
  select * into rec from public.recordings where id = p_recording;
  if not found or uid is null then return false; end if;
  if rec.owner_id = uid then return true; end if;
  if rec.owner_only or rec.status = 'hidden' or not public.naru_can_interact(uid, rec.owner_id) then return false; end if;
  select native_language, learning_language into me from public.profiles where id = uid;
  return case rec.visibility when 'evaluators_only' then me.native_language = rec.language else me.native_language = rec.language or me.learning_language = rec.language end;
end $$;

create or replace function public.evaluation_queue() returns table(recording_id uuid, language text, duration_ms int, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  perform public.naru_assert_active();
  return query
  select r.id, r.language, r.duration_ms, r.created_at
  from public.recordings r join public.profiles me on me.id = auth.uid()
  where me.status = 'active'
    and not r.owner_only
    and r.status in ('pending', 'evaluated') and r.eval_count < public.naru_const_max_evaluators_per_recording()
    and r.owner_id <> me.id and r.language = me.native_language
    and public.naru_can_interact(me.id, r.owner_id)
    and not exists (select 1 from public.evaluations e where e.recording_id = r.id and e.evaluator_id = me.id)
  order by r.created_at asc, r.id;
end $$;

create or replace function public.submit_evaluation(p_recording uuid, p_pronunciation int, p_intonation int, p_speed int, p_naturalness int, p_good text, p_improve text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); me record; rec record; eid uuid; xp_today int;
begin
  perform public.naru_assert_active();
  select status, native_language, nickname, country into me from public.profiles where id = uid;
  if me.status = 'restricted' then raise exception 'naru:restricted' using errcode = 'P0001'; end if;
  select * into rec from public.recordings where id = p_recording for update;
  if not found or rec.status = 'hidden' or rec.owner_only then raise exception 'naru:not_found' using errcode = 'P0001'; end if;
  if not public.naru_can_interact(uid, rec.owner_id) then raise exception 'naru:cannot_interact' using errcode = 'P0001'; end if;
  if rec.language <> me.native_language then raise exception 'naru:not_eligible' using errcode = 'P0001'; end if;
  if exists (select 1 from public.evaluations where recording_id = p_recording and evaluator_id = uid) then raise exception 'naru:already_evaluated' using errcode = 'P0001'; end if;
  if rec.eval_count >= public.naru_const_max_evaluators_per_recording() then raise exception 'naru:recording_full' using errcode = 'P0001'; end if;
  insert into public.evaluations (recording_id, evaluator_id, pronunciation, intonation, speed, naturalness, good_point, improve_point)
  values (p_recording, uid, p_pronunciation, p_intonation, p_speed, p_naturalness, nullif(btrim(p_good), ''), nullif(btrim(p_improve), '')) returning id into eid;
  update public.recordings set eval_count = eval_count + 1, status = 'evaluated' where id = p_recording;
  select count(*) into xp_today from public.ledger where user_id = uid and currency = 'xp' and reason = 'voice_evaluation' and kst_date = public.naru_kst_today();
  if xp_today < public.naru_const_daily_xp_eval_limit() then   -- 평가 보상은 하루 20건까지
    perform public.grant_reward(uid, 'token', public.naru_const_token_reward_voice_eval(), 'voice_eval', p_recording::text);
    perform public.grant_reward(uid, 'xp', public.naru_const_xp('voice_evaluation'), 'voice_evaluation', p_recording::text);
  end if;
  perform public.naru_notify(rec.owner_id, 'evaluation_received', jsonb_build_object('recording_id', p_recording, 'evaluation_id', eid, 'nickname', me.nickname, 'country', me.country));
  perform public.naru_log_event('evaluation_submitted', '{}', uid);
  perform public.naru_log_event('evaluation_received', '{}', rec.owner_id);
  return jsonb_build_object('evaluation_id', eid);
end $$;
