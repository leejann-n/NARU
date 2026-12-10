-- P09 안전 리뷰 반영(M1): 질문 · 답변도 채팅과 같은 연락처 규칙을 따른다. 미성년은 차단, 성인 경고는 화면(UX).
create or replace function public.submit_mission_answer(p_mission uuid, p_source text, p_age_group text, p_text text, p_note text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); m record; me record; aid uuid; first_completion boolean := false;
begin
  perform public.naru_assert_active();
  select p.native_language, p.learning_language, pp.cohort into me from public.profiles p join public.private_profiles pp on pp.user_id = p.id where p.id = uid;
  select * into m from public.missions where id = p_mission;
  if not found or (m.origin = 'user_question' and m.cohort_scope <> me.cohort) or (m.min_cohort = 'adult' and me.cohort <> 'adult') then raise exception 'naru:not_found' using errcode = 'P0001'; end if;
  if btrim(coalesce(p_text, '')) = '' or char_length(p_text) > 500 then raise exception 'naru:invalid_answer' using errcode = 'P0001'; end if;
  -- P09 안전 리뷰 M1: 미성년은 답변에도 연락처 · 링크를 못 쓴다(채팅과 같은 규칙)
  if me.cohort = 'minor' and public.naru_chat_safety(concat_ws(' ', p_text, p_note), 'minor') = 'block' then raise exception 'naru:contact_blocked' using errcode = 'P0001'; end if;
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


create or replace function public.ask_natives(p_text text, p_language text) returns uuid language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); me record; mid uuid;
begin
  perform public.naru_assert_active();
  select p.learning_language, pp.cohort into me from public.profiles p join public.private_profiles pp on pp.user_id = p.id where p.id = uid;
  if btrim(coalesce(p_text, '')) = '' or char_length(p_text) > 300 or p_language <> me.learning_language then raise exception 'naru:invalid_question' using errcode = 'P0001'; end if;
  if me.cohort = 'minor' and public.naru_chat_safety(p_text, 'minor') = 'block' then raise exception 'naru:contact_blocked' using errcode = 'P0001'; end if;
  insert into public.missions (language, category, situation_ko, situation_ja, min_cohort, origin, created_by, cohort_scope)
  values (p_language, 'ask', p_text, p_text, 'minor', 'user_question', uid, me.cohort) returning id into mid;   -- L4: 같은 그룹에만 노출
  return mid;
end $$;
