-- 기본값 뒤집기: public 스키마의 새 테이블 · 함수는 anon/authenticated/PUBLIC 에게 아무 권한도 주지 않는다.
-- 필요한 권한은 0004(테이블 SELECT) · 0005(RPC EXECUTE)에서 하나씩 명시한다. (Supabase 기본은 전부 허용이라 반드시 막는다.)
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated, public;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated, public;
alter default privileges for role postgres in schema public revoke execute on functions from anon, authenticated, public;
-- PostgreSQL은 새 함수에 PUBLIC EXECUTE를 기본으로 준다. 스키마 한정 revoke로는 못 없애므로 전역(for role)으로도 끈다.
alter default privileges for role postgres revoke execute on functions from public;

-- docs/RULES.md · src/core/constants.ts 와 같은 값. 바꿀 때는 RULES.md → constants.ts → 이 파일 → tests/cases 순서.
create function public.naru_const_signup_bonus() returns int language sql immutable as $$ select 10 $$;
create function public.naru_const_token_reward_voice_eval() returns int language sql immutable as $$ select 5 $$;
create function public.naru_const_token_reward_native_answer() returns int language sql immutable as $$ select 3 $$;
create function public.naru_const_token_reward_thanked() returns int language sql immutable as $$ select 1 $$;
create function public.naru_const_token_reward_streak_7() returns int language sql immutable as $$ select 10 $$;
create function public.naru_const_daily_token_earn_cap() returns int language sql immutable as $$ select 50 $$;
create function public.naru_const_token_cost_more_recommendations() returns int language sql immutable as $$ select 5 $$;
create function public.naru_const_more_recommendations_count() returns int language sql immutable as $$ select 5 $$;
create function public.naru_const_token_cost_friend_request() returns int language sql immutable as $$ select 5 $$;
create function public.naru_const_free_recommendations_per_day() returns int language sql immutable as $$ select 10 $$;
create function public.naru_const_free_friend_requests_per_day() returns int language sql immutable as $$ select 3 $$;
create function public.naru_const_daily_xp_eval_limit() returns int language sql immutable as $$ select 20 $$;
create function public.naru_const_max_evaluators_per_recording() returns int language sql immutable as $$ select 3 $$;
create function public.naru_const_league_size() returns int language sql immutable as $$ select 30 $$;
create function public.naru_const_overall_ranking_size() returns int language sql immutable as $$ select 100 $$;
create function public.naru_const_min_signup_age() returns int language sql immutable as $$ select 14 $$;
-- 성인 기준: 국적과 관계없이 만 19세 (ADR-018)
create function public.naru_const_adult_age() returns int language sql immutable as $$ select 19 $$;
create function public.naru_const_critical_suspend_reporters() returns int language sql immutable as $$ select 2 $$;
create function public.naru_const_normal_restrict_reporters() returns int language sql immutable as $$ select 3 $$;
create function public.naru_const_normal_restrict_window_days() returns int language sql immutable as $$ select 7 $$;
create function public.naru_const_friend_request_expire_days() returns int language sql immutable as $$ select 7 $$;
create function public.naru_const_ai_chat_retention_days() returns int language sql immutable as $$ select 30 $$;
create function public.naru_const_slang_verify_threshold() returns int language sql immutable as $$ select 3 $$;
create function public.naru_const_signed_url_ttl_seconds() returns int language sql immutable as $$ select 600 $$;
create function public.naru_const_xp(p_action text) returns int language sql immutable as $$
  select case p_action when 'daily_recording' then 10 when 'mission_complete' then 10 when 'mission_spoken_bonus' then 5
    when 'voice_evaluation' then 15 when 'native_answer' then 10 when 'streak_7' then 30 end $$;
create function public.naru_const_banned_nicknames() returns text[] language sql immutable as $$
  select array['시발','씨발','병신','개새끼','운영자','관리자','운영진','나루공식','fuck','shit','admin','administrator','moderator','official','運営','管理者','公式','死ね','ばか'] $$;
create function public.naru_const_notification_kinds() returns text[] language sql immutable as $$
  select array['evaluation_received','thanked','helpful','friend_request','friend_accepted','moderation_notice','appeal_result'] $$;
create function public.naru_const_notification_forbidden_keys() returns text[] language sql immutable as $$
  select array['age','ageband','birthdate','birthday','birthyear','dob','dateofbirth','gender','sex','cohort','viewercohort','group','isminor','minor','adult'] $$;
create function public.naru_const_event_names() returns text[] language sql immutable as $$
  select array['signup_completed','daily_recorded','mission_completed','evaluation_submitted','evaluation_received'] $$;
-- 신고 사유 → 등급 (RULES 11장). 모르는 사유는 null.
create function public.naru_report_severity(p_reason text) returns text language sql immutable as $$
  select case p_reason
    when 'illegal_filming' then 'critical' when 'sex_solicitation' then 'critical' when 'minor_sexual' then 'critical'
    when 'sexual_harassment' then 'high'
    when 'harassment' then 'normal' when 'external_contact' then 'normal' when 'impersonation' then 'normal'
    when 'spam' then 'low' when 'other' then 'low' end $$;
-- 시간: 모든 "하루" · "주"는 UTC+9 (src/lib/time.ts 와 같은 기준)
create function public.naru_kst_today() returns date language sql stable as $$ select (now() at time zone 'Asia/Seoul')::date $$;
create function public.naru_week_start(p_day date default null) returns date language sql stable as $$
  select date_trunc('week', coalesce(p_day, (now() at time zone 'Asia/Seoul')::date)::timestamp)::date $$;
-- 한도 케이스표 (tests/cases/limits.json)
create function public.naru_recommendation_blurred(p_position int, p_unlocked_batches int) returns boolean language sql immutable as $$
  select p_position > public.naru_const_free_recommendations_per_day() + p_unlocked_batches * public.naru_const_more_recommendations_count() $$;
create function public.naru_friend_request_cost(p_sent_today int) returns int language sql immutable as $$
  select case when p_sent_today >= public.naru_const_free_friend_requests_per_day() then public.naru_const_token_cost_friend_request() else 0 end $$;
-- 동점 같은 순위(1,2,2,4) 케이스표용
create function public.naru_rank_xp(p_xp int[]) returns table(ord int, rk int) language sql immutable as $$
  select t.ord::int, rank() over (order by t.x desc)::int from unnest(p_xp) with ordinality as t(x, ord) $$;
