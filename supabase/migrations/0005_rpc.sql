-- DATA_MODEL.md RPC 전부. 전부 security definer + search_path 고정. 쓰기 RPC는 첫 문장이 naru_assert_active().
-- 오류 메시지는 'naru:<코드>' 로 통일 (클라이언트가 코드로 분기). 토큰 · XP · RP는 grant_reward 만 거친다.

create function public.my_profile() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public.naru_assert_active('any');
  return (select to_jsonb(p) - 'is_demo' from public.profiles p where p.id = auth.uid());
end $$;

-- ── 가입 · 동의 ─────────────────────────────────────────
create function public.complete_profile(p_nickname text, p_country text, p_native_language text, p_level text, p_interests text[], p_can_teach text[],
  p_birth_date date, p_gender text, p_ui_language text, p_consents jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); learning text; age_years int; email_hash text; k text; w text; c jsonb;
begin
  perform public.naru_assert_active('new');
  if exists (select 1 from public.profiles where id = uid) then raise exception 'naru:profile_exists' using errcode = 'P0001'; end if;
  select encode(sha256(convert_to(lower(email), 'utf8')), 'hex') into email_hash from auth.users where id = uid;
  if exists (select 1 from public.banned_identities where identity_hash = email_hash) then raise exception 'naru:banned_identity' using errcode = 'P0001'; end if;
  if p_country not in ('kr', 'jp') or p_native_language not in ('ko', 'ja') then raise exception 'naru:invalid_profile' using errcode = 'P0001'; end if;
  learning := case p_native_language when 'ko' then 'ja' else 'ko' end;   -- C9: 배우는 언어는 모국어의 반대, 클라이언트 값 무시
  if p_birth_date is null or p_birth_date > public.naru_kst_today() then raise exception 'naru:invalid_birth_date' using errcode = 'P0001'; end if;
  age_years := date_part('year', age(public.naru_kst_today(), p_birth_date));
  if age_years < public.naru_const_min_signup_age() then raise exception 'naru:too_young' using errcode = 'P0001'; end if;
  if char_length(p_nickname) not between 2 and 12 then raise exception 'naru:invalid_nickname' using errcode = 'P0001'; end if;
  foreach w in array public.naru_const_banned_nicknames() loop
    if position(w in lower(p_nickname)) > 0 then raise exception 'naru:invalid_nickname' using errcode = 'P0001'; end if;
  end loop;
  for c in select * from jsonb_array_elements(coalesce(p_consents, '[]')) loop
    if not exists (select 1 from public.legal_documents where kind = c->>'kind' and version = coalesce((c->>'version')::int, 1)) then raise exception 'naru:invalid_consent' using errcode = 'P0001'; end if;
  end loop;
  foreach k in array array['terms', 'privacy', 'overseas_transfer', 'age14'] loop   -- 필수 동의 없이 가입 불가 (K1)
    if not exists (select 1 from jsonb_array_elements(coalesce(p_consents, '[]')) e where e->>'kind' = k) then raise exception 'naru:consent_required' using errcode = 'P0001'; end if;
  end loop;
  begin
    insert into public.profiles (id, nickname, country, native_language, learning_language, level, interests, can_teach, ui_language)
    values (uid, p_nickname, p_country, p_native_language, learning, coalesce(p_level, 'beginner'), coalesce(p_interests, '{}'), coalesce(p_can_teach, '{}'), coalesce(p_ui_language, p_native_language));
  exception when unique_violation then raise exception 'naru:nickname_taken' using errcode = 'P0001';
  end;
  insert into public.private_profiles (user_id, birth_date, gender, cohort) values (uid, p_birth_date, p_gender, 'minor');
  update public.private_profiles set cohort = public.naru_cohort(uid) where user_id = uid;
  for c in select * from jsonb_array_elements(p_consents) loop
    if (c->>'kind') <> 'voice' then   -- 음성 동의는 첫 녹음 직전에 따로 받는다 (K)
      insert into public.consents (user_id, kind, version) values (uid, c->>'kind', coalesce((c->>'version')::int, 1));
    end if;
  end loop;
  perform public.grant_reward(uid, 'token', public.naru_const_signup_bonus(), 'signup', 'signup');
  perform public.naru_log_event('signup_completed', '{}', uid);
  return jsonb_build_object('id', uid);
end $$;

create function public.record_consent(p_kind text, p_version int) returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.naru_assert_active();
  if not exists (select 1 from public.legal_documents where kind = p_kind and version = p_version) then raise exception 'naru:invalid_consent' using errcode = 'P0001'; end if;   -- 실제 있는 문서 버전만 (K1)
  update public.consents set withdrawn_at = now() where user_id = auth.uid() and kind = p_kind and withdrawn_at is null and version <> p_version;
  if not exists (select 1 from public.consents where user_id = auth.uid() and kind = p_kind and version = p_version and withdrawn_at is null) then
    insert into public.consents (user_id, kind, version) values (auth.uid(), p_kind, p_version);
  end if;
end $$;

create function public.withdraw_consent(p_kind text) returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.naru_assert_active('any');   -- 철회권은 계정 상태와 무관 (K4)
  if p_kind in ('terms', 'privacy', 'overseas_transfer', 'age14') then raise exception 'naru:required_consent' using errcode = 'P0001'; end if;
  update public.consents set withdrawn_at = now() where user_id = auth.uid() and kind = p_kind and withdrawn_at is null;
end $$;

-- ── 데모 (A-09): anon 허용 유일한 RPC. is_demo 데이터만, 쓰기 없음, 그룹 · 생년월일 · 성별은 읽지 않는다 ──
create function public.demo_browse(p_section text) returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  return case p_section
    when 'home' then jsonb_build_object(
      'daily', (select coalesce(jsonb_agg(jsonb_build_object('language', d.language, 'text', d.text, 'meaning_ko', d.meaning_ko, 'meaning_ja', d.meaning_ja, 'usage_note', d.usage_note)), '[]')
                from public.daily_sentences d where d.date = public.naru_kst_today()),
      'missions', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'category', m.category, 'situation_ko', m.situation_ko, 'situation_ja', m.situation_ja)), '[]')
                   from (select * from public.missions where origin = 'curated' and min_cohort = 'minor' order by created_at, id limit 3) m))
    when 'learn' then jsonb_build_object(
      'missions', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'language', m.language, 'category', m.category, 'situation_ko', m.situation_ko, 'situation_ja', m.situation_ja,
          'choices', (select coalesce(jsonb_agg(jsonb_build_object('text', c.text, 'naturalness', c.naturalness, 'note_ko', c.note_ko, 'note_ja', c.note_ja)), '[]') from public.mission_choices c where c.mission_id = m.id),
          'answers', (select coalesce(jsonb_agg(jsonb_build_object('source', a.source, 'age_group', a.age_group, 'text', a.text, 'ai_generated', a.ai_generated,
              'nickname', (select p.nickname from public.profiles p where p.id = a.author_id and p.is_demo), 'country', (select p.country from public.profiles p where p.id = a.author_id and p.is_demo))), '[]')
            from public.mission_answers a where a.mission_id = m.id and a.status = 'published' and (a.author_id is null or exists (select 1 from public.profiles p where p.id = a.author_id and p.is_demo)))
        )), '[]') from (select * from public.missions where origin = 'curated' and min_cohort = 'minor' order by created_at, id limit 6) m),
      'slang', (select coalesce(jsonb_agg(jsonb_build_object('language', s.language, 'term', s.term, 'meaning', s.meaning, 'example', s.example, 'status', s.status, 'ai_generated', s.ai_generated)), '[]') from public.slang_terms s))
    when 'exchange' then jsonb_build_object(
      'people', (select coalesce(jsonb_agg(jsonb_build_object('nickname', p.nickname, 'country', p.country, 'native_language', p.native_language, 'level', p.level, 'interests', p.interests, 'rp', p.rp)), '[]')
                 from (select * from public.profiles where is_demo order by nickname limit 10) p),
      'characters', (select coalesce(jsonb_agg(jsonb_build_object('name', c.name, 'language', c.language, 'avatar', c.avatar, 'ai_generated', true)), '[]') from public.ai_characters c where c.cohort_variant in ('all', 'adult')))
    when 'league' then jsonb_build_object(
      'board', (select coalesce(jsonb_agg(jsonb_build_object('nickname', t.nickname, 'country', t.country, 'xp', t.xp, 'rank', t.rk) order by t.rk), '[]')
                from (select s.nickname, s.country, s.xp, rank() over (order by s.xp desc)::int as rk
                      from (select p.nickname, p.country, (50 + (row_number() over (order by p.nickname)) * 17)::int as xp from public.profiles p where p.is_demo limit 12) s) t))
    when 'my' then jsonb_build_object('profile', (select jsonb_build_object('nickname', p.nickname, 'country', p.country, 'level', p.level, 'interests', p.interests, 'rp', p.rp)
                                                from public.profiles p where p.is_demo order by p.nickname limit 1), 'tokens', 10, 'xp', 120)
    else jsonb_build_object() end;
end $$;

-- ── 알림 ────────────────────────────────────────────────
create function public.list_notifications() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public.naru_assert_active('any');
  return jsonb_build_object(
    'unread', (select count(*) from public.notifications where user_id = auth.uid() and read_at is null),
    'items', (select coalesce(jsonb_agg(jsonb_build_object('id', n.id, 'kind', n.kind, 'payload', n.payload, 'read_at', n.read_at, 'created_at', n.created_at) order by n.created_at desc), '[]')
              from (select * from public.notifications where user_id = auth.uid() order by created_at desc limit 50) n));
end $$;

create function public.mark_notifications_read(p_ids uuid[]) returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  perform public.naru_assert_active();
  update public.notifications set read_at = now() where user_id = auth.uid() and id = any (p_ids) and read_at is null;
  get diagnostics n = row_count;
  return n;
end $$;

-- ── 녹음 · 평가 ─────────────────────────────────────────
create function public.submit_recording(p_source text, p_source_id text, p_language text, p_audio_path text, p_duration_ms int, p_visibility text) returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); me record; rid uuid := gen_random_uuid(); first_completion boolean := false;
begin
  perform public.naru_assert_active();
  select p.status, p.learning_language, pp.cohort into me from public.profiles p join public.private_profiles pp on pp.user_id = p.id where p.id = uid;
  if me.status = 'restricted' and p_visibility = 'all_learners' then raise exception 'naru:restricted' using errcode = 'P0001'; end if;   -- M1: 녹음 공개 불가
  if not exists (select 1 from public.consents where user_id = uid and kind = 'voice' and withdrawn_at is null) then raise exception 'naru:voice_consent_required' using errcode = 'P0001'; end if;
  if p_visibility not in ('evaluators_only', 'all_learners') or p_source not in ('daily', 'mission') then raise exception 'naru:invalid_recording' using errcode = 'P0001'; end if;
  if p_language <> me.learning_language or p_audio_path not like uid::text || '/%' then raise exception 'naru:invalid_recording' using errcode = 'P0001'; end if;
  if p_duration_ms not between 500 and 30000 then raise exception 'naru:invalid_duration' using errcode = 'P0001'; end if;
  insert into public.recordings (id, owner_id, cohort, source, source_id, language, audio_path, duration_ms, visibility)
  values (rid, uid, me.cohort, p_source, p_source_id, p_language, p_audio_path, p_duration_ms, p_visibility);
  if p_source = 'daily' then
    perform public.grant_reward(uid, 'xp', public.naru_const_xp('daily_recording'), 'daily_recording', rid::text);
    perform public.naru_log_event('daily_recorded', '{}', uid);
  else
    begin
      insert into public.mission_completions (user_id, mission_id, kst_date) values (uid, p_source_id::uuid, public.naru_kst_today());
      first_completion := true;
    exception when unique_violation then first_completion := false;
    end;
    if first_completion then
      perform public.grant_reward(uid, 'xp', public.naru_const_xp('mission_complete'), 'mission_complete', p_source_id);
      perform public.naru_log_event('mission_completed', '{}', uid);
    end if;
    perform public.grant_reward(uid, 'xp', public.naru_const_xp('mission_spoken_bonus'), 'mission_spoken_bonus', rid::text);
  end if;
  return rid;
end $$;

create function public.evaluation_queue() returns table(recording_id uuid, language text, duration_ms int, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
begin
  perform public.naru_assert_active();
  return query
  select r.id, r.language, r.duration_ms, r.created_at
  from public.recordings r join public.profiles me on me.id = auth.uid()
  where me.status = 'active'                                           -- restricted는 평가 불가 (M1)
    and r.status in ('pending', 'evaluated') and r.eval_count < public.naru_const_max_evaluators_per_recording()
    and r.owner_id <> me.id and r.language = me.native_language       -- V2: 평가자 모국어 = 녹음 언어
    and public.naru_can_interact(me.id, r.owner_id)                   -- C4: 같은 그룹 · 차단 아님 · 활성
    and not exists (select 1 from public.evaluations e where e.recording_id = r.id and e.evaluator_id = me.id)
  order by r.created_at asc, r.id;
end $$;

create function public.submit_evaluation(p_recording uuid, p_pronunciation int, p_intonation int, p_speed int, p_naturalness int, p_good text, p_improve text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); me record; rec record; eid uuid; xp_today int;
begin
  perform public.naru_assert_active();
  select status, native_language, nickname, country into me from public.profiles where id = uid;
  if me.status = 'restricted' then raise exception 'naru:restricted' using errcode = 'P0001'; end if;
  select * into rec from public.recordings where id = p_recording for update;
  if not found or rec.status = 'hidden' then raise exception 'naru:not_found' using errcode = 'P0001'; end if;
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

create function public.react_to_evaluation(p_evaluation uuid, p_helpful boolean, p_thanked boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); ev record; nick text; ctry text;
begin
  perform public.naru_assert_active();
  select e.id, e.evaluator_id, e.helpful, e.thanked, r.owner_id into ev from public.evaluations e join public.recordings r on r.id = e.recording_id where e.id = p_evaluation for update of e;
  if not found or ev.owner_id <> uid then raise exception 'naru:not_found' using errcode = 'P0001'; end if;
  if not public.naru_can_interact(uid, ev.evaluator_id) then raise exception 'naru:cannot_interact' using errcode = 'P0001'; end if;
  select nickname, country into nick, ctry from public.profiles where id = uid;
  if p_helpful and not ev.helpful then
    update public.evaluations set helpful = true where id = p_evaluation;
    perform public.grant_reward(ev.evaluator_id, 'rp', 2, 'helpful', uid::text || ':' || p_evaluation::text);
    perform public.naru_notify(ev.evaluator_id, 'helpful', jsonb_build_object('evaluation_id', p_evaluation, 'nickname', nick, 'country', ctry));
  end if;
  if p_thanked and not ev.thanked then
    update public.evaluations set thanked = true where id = p_evaluation;
    perform public.grant_reward(ev.evaluator_id, 'token', public.naru_const_token_reward_thanked(), 'thanked', uid::text || ':' || ev.evaluator_id::text);
    perform public.grant_reward(ev.evaluator_id, 'rp', 1, 'thanked', uid::text || ':' || ev.evaluator_id::text);
    perform public.naru_notify(ev.evaluator_id, 'thanked', jsonb_build_object('evaluation_id', p_evaluation, 'nickname', nick, 'country', ctry));
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- 재생 권한 (V4): 녹음자 본인 · 자격 있는 평가자(evaluators_only) · 같은 그룹 학습자(all_learners). Storage 정책도 이 함수를 쓴다.
create function public.naru_can_play_recording(p_recording uuid) returns boolean language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); rec record; me record;
begin
  select * into rec from public.recordings where id = p_recording;
  if not found or uid is null then return false; end if;
  if rec.owner_id = uid then return true; end if;
  if rec.status = 'hidden' or not public.naru_can_interact(uid, rec.owner_id) then return false; end if;
  select native_language, learning_language into me from public.profiles where id = uid;
  return case rec.visibility when 'evaluators_only' then me.native_language = rec.language else me.native_language = rec.language or me.learning_language = rec.language end;
end $$;

create function public.get_audio_url(p_recording uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); rec record;
begin
  perform public.naru_assert_active();
  select * into rec from public.recordings where id = p_recording;
  if not found then raise exception 'naru:not_found' using errcode = 'P0001'; end if;
  if rec.owner_id <> uid and not public.naru_can_interact(uid, rec.owner_id) then raise exception 'naru:cannot_interact' using errcode = 'P0001'; end if;
  if not public.naru_can_play_recording(p_recording) then raise exception 'naru:not_eligible' using errcode = 'P0001'; end if;
  -- 서명 URL(10분)은 클라이언트가 Storage에서 만든다. Storage 정책이 같은 판정 함수를 쓰므로 허용된 사람만 만들 수 있다.
  return jsonb_build_object('bucket', 'recordings', 'path', rec.audio_path, 'expires_in', public.naru_const_signed_url_ttl_seconds());
end $$;

-- Supabase는 storage.objects 직접 삭제를 막는다(Storage API만 허용). 그래서 DB 행(평가 cascade)을 지우고 파일 경로를 돌려주면
-- 클라이언트가 Storage API로 파일을 지운다(recordings_delete_own 정책). 탈퇴 시 남은 파일은 delete-account Edge Function이 정리한다.
create function public.delete_recording(p_recording uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare rec record;
begin
  perform public.naru_assert_active('any');
  select * into rec from public.recordings where id = p_recording and owner_id = auth.uid();
  if not found then raise exception 'naru:not_found' using errcode = 'P0001'; end if;
  -- M5: 중대 신고 증거가 걸린 녹음은 신고된 사람이 지울 수 없다 (사건 종결 후 관리자 처리)
  if exists (select 1 from public.reports r join public.evidence_holds eh on eh.report_id = r.id where r.target_type = 'recording' and r.target_id = p_recording::text) then
    raise exception 'naru:evidence_hold' using errcode = 'P0001';
  end if;
  delete from public.recordings where id = p_recording;   -- 평가는 cascade (V5)
  return jsonb_build_object('bucket', 'recordings', 'path', rec.audio_path);
end $$;

-- ── 학습 ────────────────────────────────────────────────
create function public.submit_mission_answer(p_mission uuid, p_source text, p_age_group text, p_text text, p_note text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); m record; me record; aid uuid; first_completion boolean := false;
begin
  perform public.naru_assert_active();
  select p.native_language, p.learning_language, pp.cohort into me from public.profiles p join public.private_profiles pp on pp.user_id = p.id where p.id = uid;
  select * into m from public.missions where id = p_mission;
  if not found or (m.origin = 'user_question' and m.cohort_scope <> me.cohort) or (m.min_cohort = 'adult' and me.cohort <> 'adult') then raise exception 'naru:not_found' using errcode = 'P0001'; end if;
  if btrim(coalesce(p_text, '')) = '' or char_length(p_text) > 500 then raise exception 'naru:invalid_answer' using errcode = 'P0001'; end if;
  if p_source = 'native' then   -- 원어민 답변 (L1 · 보상)
    if m.language <> me.native_language then raise exception 'naru:not_eligible' using errcode = 'P0001'; end if;
    insert into public.mission_answers (mission_id, author_id, source, age_group, text, note, ai_generated) values (p_mission, uid, 'native', p_age_group, p_text, p_note, false) returning id into aid;
    perform public.grant_reward(uid, 'token', public.naru_const_token_reward_native_answer(), 'native_answer', aid::text);
    perform public.grant_reward(uid, 'xp', public.naru_const_xp('native_answer'), 'native_answer', aid::text);
    return jsonb_build_object('answer_id', aid);
  elsif p_source = 'learner' then   -- 학습자의 직접 쓰기 제출 = 미션 완료
    if m.language <> me.learning_language then raise exception 'naru:not_eligible' using errcode = 'P0001'; end if;
    begin
      insert into public.mission_completions (user_id, mission_id, kst_date) values (uid, p_mission, public.naru_kst_today());
      first_completion := true;
    exception when unique_violation then first_completion := false;
    end;
    if first_completion then
      perform public.grant_reward(uid, 'xp', public.naru_const_xp('mission_complete'), 'mission_complete', p_mission::text);
      perform public.naru_log_event('mission_completed', '{}', uid);
    end if;
    return jsonb_build_object('completed', first_completion);
  end if;
  raise exception 'naru:invalid_answer' using errcode = 'P0001';
end $$;

create function public.react_answer(p_answer uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); a record; nick text; ctry text; inserted int; pair text;
begin
  perform public.naru_assert_active();
  select a2.id, a2.author_id into a from public.mission_answers a2 join public.missions m on m.id = a2.mission_id
   where a2.id = p_answer and a2.status = 'published' and (m.origin = 'curated' or m.cohort_scope = public.naru_my_cohort()) and (m.min_cohort = 'minor' or public.naru_my_cohort() = 'adult');
  if not found then raise exception 'naru:not_found' using errcode = 'P0001'; end if;
  if a.author_id = uid then raise exception 'naru:invalid_target' using errcode = 'P0001'; end if;
  insert into public.answer_reactions (user_id, answer_id) values (uid, p_answer) on conflict do nothing;
  get diagnostics inserted = row_count;
  if inserted = 0 then return jsonb_build_object('duplicate', true); end if;
  if a.author_id is not null then
    -- R1: 보낸 사람 · 대상(작성자)별 1회. 그룹이 다르면 원장에 상대 UUID가 남지 않도록 해시한다.
    pair := case when public.naru_can_interact(uid, a.author_id) then uid::text || ':' || a.author_id::text else md5(uid::text || ':' || a.author_id::text) end;
    perform public.grant_reward(a.author_id, 'token', public.naru_const_token_reward_thanked(), 'thanked', pair);
    perform public.grant_reward(a.author_id, 'rp', 1, 'thanked', pair);
    -- 그룹이 다르면 알림에 보낸 사람 닉네임을 싣지 않는다 (미성년 ↔ 성인이 서로를 알게 되지 않도록)
    if public.naru_can_interact(uid, a.author_id) then
      select nickname, country into nick, ctry from public.profiles where id = uid;
      perform public.naru_notify(a.author_id, 'thanked', jsonb_build_object('answer_id', p_answer, 'nickname', nick, 'country', ctry));
    end if;
  end if;
  return jsonb_build_object('ok', true);
end $$;

create function public.ask_natives(p_text text, p_language text) returns uuid language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); me record; mid uuid;
begin
  perform public.naru_assert_active();
  select p.learning_language, pp.cohort into me from public.profiles p join public.private_profiles pp on pp.user_id = p.id where p.id = uid;
  if btrim(coalesce(p_text, '')) = '' or char_length(p_text) > 300 or p_language <> me.learning_language then raise exception 'naru:invalid_question' using errcode = 'P0001'; end if;
  insert into public.missions (language, category, situation_ko, situation_ja, min_cohort, origin, created_by, cohort_scope)
  values (p_language, 'ask', p_text, p_text, 'minor', 'user_question', uid, me.cohort) returning id into mid;   -- L4: 같은 그룹에만 노출
  return mid;
end $$;

create function public.confirm_slang(p_slang uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); s record; n int; inserted int;
begin
  perform public.naru_assert_active();
  select * into s from public.slang_terms where id = p_slang;
  if not found then raise exception 'naru:not_found' using errcode = 'P0001'; end if;
  if s.language <> (select native_language from public.profiles where id = uid) then raise exception 'naru:not_eligible' using errcode = 'P0001'; end if;
  insert into public.slang_confirmations (slang_id, user_id) values (p_slang, uid) on conflict do nothing;
  get diagnostics inserted = row_count;
  if inserted = 0 then raise exception 'naru:already_confirmed' using errcode = 'P0001'; end if;
  select count(*) into n from public.slang_confirmations where slang_id = p_slang;
  if n >= public.naru_const_slang_verify_threshold() then update public.slang_terms set status = 'native_verified' where id = p_slang; end if;
  return jsonb_build_object('count', n, 'status', case when n >= public.naru_const_slang_verify_threshold() then 'native_verified' else 'checking' end);
end $$;

-- ── 교류 ────────────────────────────────────────────────
create function public.get_recommendations() returns table(candidate_id uuid, rank_position int, blurred boolean, nickname text, country text, common_interests int)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare uid uuid := auth.uid(); me record; today date := public.naru_kst_today(); batches int; pos int := 0; r record; limit_pos int;
begin
  perform public.naru_assert_active();
  select native_language, learning_language, interests into me from public.profiles where id = uid;
  select count(*) into batches from public.recommendation_unlocks where user_id = uid and kst_date = today;
  limit_pos := public.naru_const_free_recommendations_per_day() + batches * public.naru_const_more_recommendations_count() + public.naru_const_more_recommendations_count();
  for r in
    select p.id as cid, p.nickname as nick, p.country as ctry,
           (select count(*) from unnest(p.interests) i where i = any (me.interests))::int as common,
           (select count(*) from public.ledger l where l.user_id = p.id and l.kst_date >= today - 7)::int as activity, p.rp as prp
    from public.profiles p
    where p.id <> uid and not p.is_demo
      and p.native_language = me.learning_language and p.learning_language = me.native_language   -- X1: 서로의 언어
      and public.naru_can_interact(uid, p.id)                                                    -- C4
      and not exists (select 1 from public.friendships f where f.user_a = least(uid, p.id) and f.user_b = greatest(uid, p.id) and f.status = 'active')
      and not exists (select 1 from public.friend_requests fr where fr.status = 'pending' and ((fr.from_id = uid and fr.to_id = p.id) or (fr.from_id = p.id and fr.to_id = uid)))
    order by common desc, activity desc, prp desc, p.id                                           -- X2: 관심사 → 최근 활동 → RP (외모 · 나이 · 성별 없음)
  loop
    pos := pos + 1;
    exit when pos > limit_pos;
    if public.naru_recommendation_blurred(pos, batches) then
      candidate_id := null; rank_position := pos; blurred := true; nickname := null; country := null; common_interests := null;
    else
      insert into public.recommendation_views (user_id, kst_date, candidate_id, position) values (uid, today, r.cid, pos) on conflict do nothing;
      candidate_id := r.cid; rank_position := pos; blurred := false; nickname := r.nick; country := r.ctry; common_interests := r.common;
    end if;
    return next;
  end loop;
end $$;

create function public.unlock_more_recommendations() returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); unlock_id uuid; res jsonb;
begin
  perform public.naru_assert_active();
  insert into public.recommendation_unlocks (user_id, kst_date, count) values (uid, public.naru_kst_today(), public.naru_const_more_recommendations_count()) returning id into unlock_id;
  res := public.grant_reward(uid, 'token', -public.naru_const_token_cost_more_recommendations(), 'more_recommendations', unlock_id::text);   -- R3: 차감 + 해제 한 트랜잭션
  if res->>'outcome' <> 'granted' then raise exception 'naru:insufficient_tokens' using errcode = 'P0001'; end if;   -- 예외로 unlock 행도 함께 롤백
  return jsonb_build_object('unlock_id', unlock_id);
end $$;

create function public.send_friend_request(p_to uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); me record; sent int; cost int; rid uuid := gen_random_uuid(); res jsonb;
begin
  perform public.naru_assert_active();
  select status, nickname, country into me from public.profiles where id = uid for update;   -- 같은 사용자의 동시 신청을 한 줄로 세워 무료 횟수를 정확히 센다
  if me.status = 'restricted' then raise exception 'naru:restricted' using errcode = 'P0001'; end if;
  if not public.naru_can_interact(uid, p_to) then raise exception 'naru:cannot_interact' using errcode = 'P0001'; end if;
  if exists (select 1 from public.friendships where user_a = least(uid, p_to) and user_b = greatest(uid, p_to) and status = 'active') then raise exception 'naru:already_friends' using errcode = 'P0001'; end if;
  if exists (select 1 from public.friend_requests where status = 'pending' and ((from_id = uid and to_id = p_to) or (from_id = p_to and to_id = uid))) then raise exception 'naru:already_requested' using errcode = 'P0001'; end if;
  select count(*) into sent from public.friend_requests where from_id = uid and (created_at at time zone 'Asia/Seoul')::date = public.naru_kst_today();
  cost := public.naru_friend_request_cost(sent);
  insert into public.friend_requests (id, from_id, to_id, paid_with_token) values (rid, uid, p_to, cost > 0);
  if cost > 0 then
    res := public.grant_reward(uid, 'token', -cost, 'friend_request', rid::text);
    if res->>'outcome' <> 'granted' then raise exception 'naru:insufficient_tokens' using errcode = 'P0001'; end if;
  end if;
  perform public.naru_notify(p_to, 'friend_request', jsonb_build_object('request_id', rid, 'nickname', me.nickname, 'country', me.country));
  return jsonb_build_object('request_id', rid, 'cost', cost);
end $$;

create function public.respond_friend_request(p_request uuid, p_accept boolean) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); fr record; me record;
begin
  perform public.naru_assert_active();
  select * into fr from public.friend_requests where id = p_request and to_id = uid and status = 'pending' for update;
  if not found then raise exception 'naru:not_found' using errcode = 'P0001'; end if;
  if fr.created_at < now() - make_interval(days => public.naru_const_friend_request_expire_days()) then
    update public.friend_requests set status = 'expired' where id = p_request;
    return jsonb_build_object('status', 'expired');
  end if;
  if not public.naru_can_interact(uid, fr.from_id) then raise exception 'naru:cannot_interact' using errcode = 'P0001'; end if;
  update public.friend_requests set status = case when p_accept then 'accepted' else 'rejected' end where id = p_request;
  if p_accept then
    insert into public.friendships (user_a, user_b) values (least(uid, fr.from_id), greatest(uid, fr.from_id)) on conflict do nothing;
    select nickname, country into me from public.profiles where id = uid;
    perform public.naru_notify(fr.from_id, 'friend_accepted', jsonb_build_object('nickname', me.nickname, 'country', me.country));
  end if;
  return jsonb_build_object('status', case when p_accept then 'accepted' else 'rejected' end);
end $$;

create function public.send_message(p_friend uuid, p_body text) returns uuid language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); me record; mid uuid;
begin
  perform public.naru_assert_active();
  select p.status, pp.cohort into me from public.profiles p join public.private_profiles pp on pp.user_id = p.id where p.id = uid;
  if me.status = 'restricted' then raise exception 'naru:restricted' using errcode = 'P0001'; end if;
  if not public.naru_can_interact(uid, p_friend) then raise exception 'naru:cannot_interact' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.friendships where user_a = least(uid, p_friend) and user_b = greatest(uid, p_friend) and status = 'active') then raise exception 'naru:not_friends' using errcode = 'P0001'; end if;
  if btrim(coalesce(p_body, '')) = '' or char_length(p_body) > 1000 then raise exception 'naru:invalid_message' using errcode = 'P0001'; end if;
  -- 임시 최소 검사(C6): 미성년은 링크 · 이메일 · 긴 숫자열 차단. 전체 연락처 감지(X-09)는 P09에서 chat-safety 케이스표로 완성한다.
  if me.cohort = 'minor' and p_body ~* '(https?://|www\.|@|[0-9０-９][0-9０-９ .()-]{7,}[0-9０-９])' then raise exception 'naru:contact_blocked' using errcode = 'P0001'; end if;
  insert into public.messages (user_a, user_b, sender_id, body) values (least(uid, p_friend), greatest(uid, p_friend), uid, p_body) returning id into mid;
  return mid;
end $$;

-- ── 리그 ────────────────────────────────────────────────
create function public.league_board(p_scope text) returns table(user_id uuid, nickname text, country text, xp int, rank int, is_me boolean)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare uid uuid := auth.uid();
begin
  perform public.naru_assert_active();
  if p_scope = 'weekly' then
    return query
    select b.user_id, p.nickname, p.country, b.weekly_xp, b.rank, b.user_id = uid
    from public.league_board_v b join public.profiles p on p.id = b.user_id
    where b.league_id = (select m.league_id from public.league_members m where m.user_id = uid and m.week_start = public.naru_week_start())
      and (b.user_id = uid or public.naru_can_interact(uid, b.user_id))     -- C4: 목록에도 같은 그룹만
    order by b.rank, p.nickname;
  elsif p_scope = 'overall' then
    return query
    select t.user_id, t.nickname, t.country, t.xp, (rank() over (order by t.xp desc))::int, t.user_id = uid
    from (select p.id as user_id, p.nickname, p.country, coalesce((select sum(l.amount) from public.ledger l where l.user_id = p.id and l.currency = 'xp'), 0)::int as xp
          from public.profiles p where not p.hide_from_league and not p.is_demo and (p.id = uid or public.naru_can_interact(uid, p.id))) t
    order by 5, t.nickname limit public.naru_const_overall_ranking_size();
  else
    raise exception 'naru:invalid_scope' using errcode = 'P0001';
  end if;
end $$;

-- ── 안전 ────────────────────────────────────────────────
create function public.block_user(p_user uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.naru_assert_active();
  if p_user = auth.uid() or not exists (select 1 from public.profiles where id = p_user) then raise exception 'naru:invalid_target' using errcode = 'P0001'; end if;
  insert into public.blocks (blocker_id, blocked_id) values (auth.uid(), p_user) on conflict do nothing;
  update public.friend_requests set status = 'rejected' where status = 'pending' and ((from_id = auth.uid() and to_id = p_user) or (from_id = p_user and to_id = auth.uid()));
end $$;

create function public.unblock_user(p_user uuid) returns void language plpgsql security definer set search_path = public as $$
begin
  perform public.naru_assert_active();
  delete from public.blocks where blocker_id = auth.uid() and blocked_id = p_user;
end $$;

create function public.submit_report(p_target_type text, p_target_id text, p_reason text, p_detail text) returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); tu uuid; sev text := public.naru_report_severity(p_reason); rid uuid;
begin
  perform public.naru_assert_active();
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
  if tu is not null then perform public.naru_apply_report_actions(tu); end if;
  return rid;
end $$;

create function public.admin_queue() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  perform public.naru_assert_active();
  if not public.naru_is_admin() then raise exception 'naru:not_admin' using errcode = 'P0001'; end if;
  return jsonb_build_object(
    'pending_count', (select count(*) from public.reports where status = 'open'),
    'items', (select coalesce(jsonb_agg(to_jsonb(q)), '[]') from (
      select r.id, r.severity, r.reason, r.target_type, r.target_id, r.target_user_id, r.detail, r.created_at,
             (select nickname from public.profiles where id = r.target_user_id) as target_nickname,
             (select status from public.profiles where id = r.target_user_id) as target_status
      from public.reports r where r.status = 'open'
      order by case r.severity when 'critical' then 0 when 'high' then 1 when 'normal' then 2 else 3 end, r.created_at limit 100) q));
end $$;

create function public.admin_decide(p_report uuid, p_action text, p_note text) returns jsonb language plpgsql security definer set search_path = public as $$
declare rep record;
begin
  perform public.naru_assert_active();
  if not public.naru_is_admin() then raise exception 'naru:not_admin' using errcode = 'P0001'; end if;
  if p_action not in ('dismiss', 'warn', 'suspend_7d', 'suspend_30d', 'ban') then raise exception 'naru:invalid_action' using errcode = 'P0001'; end if;
  select * into rep from public.reports where id = p_report and status = 'open' for update;
  if not found or rep.target_user_id is null then raise exception 'naru:not_found' using errcode = 'P0001'; end if;
  insert into public.moderation_actions (admin_id, target_user_id, report_id, action, note) values (auth.uid(), rep.target_user_id, p_report, p_action, p_note);
  if p_action = 'dismiss' then
    update public.reports set status = 'dismissed' where id = p_report;
    if not exists (select 1 from public.reports where target_id = rep.target_id and status = 'open' and severity = 'critical') then   -- 다른 중대 신고가 열려 있으면 숨김 유지
      update public.recordings set status = case when eval_count > 0 then 'evaluated' else 'pending' end where status = 'hidden' and id::text = rep.target_id and rep.target_type = 'recording';
      update public.messages set hidden = false where id::text = rep.target_id and rep.target_type = 'message';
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
      insert into public.banned_identities (identity_hash, reason) select encode(sha256(convert_to(lower(u.email), 'utf8')), 'hex'), rep.reason from auth.users u where u.id = rep.target_user_id on conflict do nothing;   -- 재가입 차단
    end if;
  end if;
  perform public.naru_notify(rep.target_user_id, 'moderation_notice', jsonb_build_object('action', p_action));
  return jsonb_build_object('ok', true);
end $$;

create function public.submit_appeal(p_body text) returns uuid language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); aid uuid; act uuid;
begin
  perform public.naru_assert_active('any');   -- 정지 · 영구 정지 계정도 이의 제기는 할 수 있다
  if (select status from public.profiles where id = uid) = 'active' then raise exception 'naru:no_action_to_appeal' using errcode = 'P0001'; end if;
  if exists (select 1 from public.appeals where user_id = uid) then raise exception 'naru:appeal_exists' using errcode = 'P0001'; end if;   -- 1회
  select id into act from public.moderation_actions where target_user_id = uid order by created_at desc limit 1;
  insert into public.appeals (user_id, action_id, body) values (uid, act, p_body) returning id into aid;
  return aid;
end $$;

create function public.admin_resolve_appeal(p_appeal uuid, p_decision text) returns void language plpgsql security definer set search_path = public as $$
declare ap record;
begin
  perform public.naru_assert_active();
  if not public.naru_is_admin() then raise exception 'naru:not_admin' using errcode = 'P0001'; end if;
  if p_decision not in ('accept', 'reject') then raise exception 'naru:invalid_action' using errcode = 'P0001'; end if;
  select * into ap from public.appeals where id = p_appeal and status = 'open' for update;
  if not found then raise exception 'naru:not_found' using errcode = 'P0001'; end if;
  update public.appeals set status = case p_decision when 'accept' then 'accepted' else 'rejected' end where id = p_appeal;
  if p_decision = 'accept' then update public.profiles set status = 'active', suspended_until = null where id = ap.user_id and status <> 'banned'; end if;
  perform public.naru_notify(ap.user_id, 'appeal_result', jsonb_build_object('decision', p_decision));
end $$;

create function public.export_my_data() returns jsonb language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  perform public.naru_assert_active('any');
  return jsonb_build_object(
    'profile', (select to_jsonb(p) - 'is_demo' from public.profiles p where p.id = uid),
    'private_profile', (select to_jsonb(pp) from public.private_profiles pp where pp.user_id = uid),
    'consents', (select coalesce(jsonb_agg(to_jsonb(c)), '[]') from public.consents c where c.user_id = uid),
    'ledger', (select coalesce(jsonb_agg(to_jsonb(l)), '[]') from public.ledger l where l.user_id = uid),
    'recordings', (select coalesce(jsonb_agg(to_jsonb(r)), '[]') from public.recordings r where r.owner_id = uid),
    'messages', (select coalesce(jsonb_agg(to_jsonb(m)), '[]') from public.messages m where m.sender_id = uid),
    'notifications', (select coalesce(jsonb_agg(to_jsonb(n)), '[]') from public.notifications n where n.user_id = uid));
end $$;

-- ── 권한: 앱 역할이 부를 수 있는 RPC만 명시적으로 연다 ─────
grant execute on function
  public.my_profile(), public.complete_profile(text, text, text, text, text[], text[], date, text, text, jsonb),
  public.record_consent(text, int), public.withdraw_consent(text),
  public.list_notifications(), public.mark_notifications_read(uuid[]),
  public.submit_recording(text, text, text, text, int, text), public.evaluation_queue(),
  public.submit_evaluation(uuid, int, int, int, int, text, text), public.react_to_evaluation(uuid, boolean, boolean),
  public.naru_can_play_recording(uuid), public.get_audio_url(uuid), public.delete_recording(uuid),
  public.submit_mission_answer(uuid, text, text, text, text), public.react_answer(uuid), public.ask_natives(text, text), public.confirm_slang(uuid),
  public.get_recommendations(), public.unlock_more_recommendations(), public.send_friend_request(uuid), public.respond_friend_request(uuid, boolean),
  public.send_message(uuid, text), public.league_board(text), public.block_user(uuid), public.unblock_user(uuid),
  public.submit_report(text, text, text, text), public.admin_queue(), public.admin_decide(uuid, text, text),
  public.submit_appeal(text), public.admin_resolve_appeal(uuid, text), public.export_my_data()
  to authenticated;
grant execute on function public.demo_browse(text) to anon, authenticated;   -- 로그인 없이 둘러보기 (A-09). 유일한 anon 허용 RPC
