-- 모든 public 테이블 RLS on. 정책이 없으면 아무도 못 읽는다(기본 거부). 쓰기 정책은 하나도 없다 — 쓰기는 RPC(security definer)로만.
do $$ declare t text; begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- 내 그룹 (본인 것만 돌려준다)
create function public.naru_my_cohort() returns text language sql stable security definer set search_path = public as $$
  select cohort from public.private_profiles where user_id = auth.uid() $$;
grant execute on function public.naru_my_cohort() to authenticated;

-- 읽기 권한(SELECT)만 연다. INSERT/UPDATE/DELETE는 앱 역할에 절대 주지 않는다.
-- 열 단위 제한: 다른 사람에게 보이면 안 되는 열(status · is_demo · 설정 · author_id …)은 열 권한에서 뺀다.
grant select (id, nickname, country, native_language, learning_language, level, interests, can_teach, rp, created_at) on public.profiles to authenticated;
grant select (id, mission_id, source, age_group, text, note, ai_generated, status, created_at) on public.mission_answers to authenticated;
grant select on public.private_profiles, public.consents, public.user_roles, public.banned_identities, public.daily_sentences,
  public.recordings, public.evaluations, public.missions, public.mission_completions, public.mission_choices, public.answer_reactions, public.bookmarks,
  public.slang_terms, public.slang_confirmations, public.recommendation_views, public.recommendation_unlocks, public.friend_requests, public.friendships,
  public.messages, public.message_translations, public.ai_characters, public.ai_messages, public.ai_usage, public.leagues, public.league_members,
  public.ledger, public.notifications, public.events, public.blocks, public.reports, public.moderation_actions, public.appeals, public.evidence_holds,
  public.country_totals_v to authenticated;
grant select on public.legal_documents to anon, authenticated;

-- 프로필: 본인 + naru_can_interact 통과 상대 (C4 · 프로필 열람)
create policy profiles_read on public.profiles for select to authenticated using (id = auth.uid() or public.naru_can_interact(auth.uid(), id));
create policy private_profiles_own on public.private_profiles for select to authenticated using (user_id = auth.uid());
create policy consents_own on public.consents for select to authenticated using (user_id = auth.uid());
create policy legal_read on public.legal_documents for select to anon, authenticated using (true);
create policy user_roles_admin on public.user_roles for select to authenticated using (public.naru_is_admin());
create policy daily_sentences_read on public.daily_sentences for select to authenticated using (true);
create policy recordings_own on public.recordings for select to authenticated using (owner_id = auth.uid());
create policy evaluations_party on public.evaluations for select to authenticated using (
  evaluator_id = auth.uid() or exists (select 1 from public.recordings r where r.id = recording_id and r.owner_id = auth.uid()));
-- 미션: 운영 제공은 전체(성인 지향은 성인만), 사용자 질문은 같은 그룹만 (L3 · L4)
create policy missions_read on public.missions for select to authenticated using (
  (origin = 'curated' and (min_cohort = 'minor' or public.naru_my_cohort() = 'adult'))
  or (origin = 'user_question' and cohort_scope = public.naru_my_cohort()));
create policy mission_choices_read on public.mission_choices for select to authenticated using (exists (select 1 from public.missions m where m.id = mission_id));
create policy mission_answers_read on public.mission_answers for select to authenticated using (
  status = 'published' and exists (select 1 from public.missions m where m.id = mission_id));
create policy mission_completions_own on public.mission_completions for select to authenticated using (user_id = auth.uid());
create policy answer_reactions_own on public.answer_reactions for select to authenticated using (user_id = auth.uid());
create policy bookmarks_own on public.bookmarks for select to authenticated using (user_id = auth.uid());
create policy slang_read on public.slang_terms for select to authenticated using (true);
create policy slang_confirmations_own on public.slang_confirmations for select to authenticated using (user_id = auth.uid());
create policy recommendation_views_own on public.recommendation_views for select to authenticated using (user_id = auth.uid());
create policy recommendation_unlocks_own on public.recommendation_unlocks for select to authenticated using (user_id = auth.uid());
create policy friend_requests_party on public.friend_requests for select to authenticated using (from_id = auth.uid() or to_id = auth.uid());
create policy friendships_party on public.friendships for select to authenticated using (user_a = auth.uid() or user_b = auth.uid());
create policy messages_party on public.messages for select to authenticated using ((user_a = auth.uid() or user_b = auth.uid()) and not hidden);
create policy message_translations_party on public.message_translations for select to authenticated using (exists (select 1 from public.messages m where m.id = message_id));
create policy ai_characters_read on public.ai_characters for select to authenticated using (cohort_variant in ('all', public.naru_my_cohort()));
create policy ai_messages_own on public.ai_messages for select to authenticated using (user_id = auth.uid());
create policy ai_usage_own on public.ai_usage for select to authenticated using (user_id = auth.uid());
create policy ledger_own on public.ledger for select to authenticated using (user_id = auth.uid());
create policy notifications_own on public.notifications for select to authenticated using (user_id = auth.uid());
create policy blocks_own on public.blocks for select to authenticated using (blocker_id = auth.uid());
create policy reports_own_or_admin on public.reports for select to authenticated using (reporter_id = auth.uid() or public.naru_is_admin());
create policy moderation_actions_admin on public.moderation_actions for select to authenticated using (public.naru_is_admin());
create policy appeals_own_or_admin on public.appeals for select to authenticated using (user_id = auth.uid() or public.naru_is_admin());
create policy evidence_holds_admin on public.evidence_holds for select to authenticated using (public.naru_is_admin());
-- banned_identities · events · leagues · league_members: 정책 없음 = 앱 역할은 항상 0행 (서버 · RPC만)
