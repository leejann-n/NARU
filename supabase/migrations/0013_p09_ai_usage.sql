-- P09 (AI4): AI 하루 60건 상한을 서버가 센다. Edge Function(ai-chat · ai-translate)이 service_role로만 부른다.
-- 새로 AI를 부를 때만 세고, 이미 만들어 캐시된 번역을 다시 보는 것은 세지 않는다(항상 허용).
create function public.naru_const_ai_daily_limit() returns int language sql immutable as $$ select 60 $$;

-- 한 건 예약. 한도를 넘으면 false(아무것도 늘리지 않는다). 같은 사용자의 동시 호출도 한 문장 UPDATE로 정확히 센다.
create function public.naru_ai_reserve(p_user uuid, p_cached boolean) returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if p_cached then return true; end if;
  insert into public.ai_usage (user_id, kst_date, count) values (p_user, public.naru_kst_today(), 0) on conflict do nothing;
  update public.ai_usage set count = count + 1
   where user_id = p_user and kst_date = public.naru_kst_today() and count < public.naru_const_ai_daily_limit()
   returning count into n;
  return n is not null;
end $$;

-- 내부 전용: 앱 역할은 부를 수 없다(0008 방식).
revoke all on function public.naru_const_ai_daily_limit(), public.naru_ai_reserve(uuid, boolean) from public, anon, authenticated;
