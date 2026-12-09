-- pg_cron이 SQL 함수를 직접 호출한다 (Edge Function 아님). KST = UTC+9 이므로 00:00 KST = 15:00 UTC(전날).
create extension if not exists pg_cron;

-- 친구 신청 7일 만료 (X8)
create function public.naru_expire_friend_requests() returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update public.friend_requests set status = 'expired' where status = 'pending' and created_at < now() - make_interval(days => public.naru_const_friend_request_expire_days());
  get diagnostics n = row_count;
  return n;
end $$;
-- AI 대화 30일 후 삭제 (AI6)
create function public.naru_purge_ai_messages() returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from public.ai_messages where created_at < now() - make_interval(days => public.naru_const_ai_chat_retention_days());
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.naru_expire_friend_requests(), public.naru_purge_ai_messages() from public, anon, authenticated;

select cron.schedule('naru-recompute-cohorts', '0 15 * * *', 'select public.naru_recompute_cohorts()');      -- 매일 00:00 KST
select cron.schedule('naru-rebuild-leagues', '0 15 * * 0', 'select public.naru_rebuild_leagues()');          -- 월요일 00:00 KST (= 일요일 15:00 UTC)
select cron.schedule('naru-expire-friend-requests', '10 15 * * *', 'select public.naru_expire_friend_requests()');
select cron.schedule('naru-purge-ai-messages', '20 15 * * *', 'select public.naru_purge_ai_messages()');
