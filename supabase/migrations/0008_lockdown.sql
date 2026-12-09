-- 마지막 안전망: 어떤 함수도 PUBLIC · anon 에게 열려 있지 않다. 유일한 예외는 demo_browse (A-09).
revoke execute on all functions in schema public from public, anon;
grant execute on function public.demo_browse(text) to anon;
-- 앱 역할이 호출 가능한 함수는 0003 · 0004 · 0005 · 0006에서 명시한 것뿐이다. 내부 전용 함수는 authenticated도 호출할 수 없다.
revoke execute on function public.grant_reward(uuid, text, int, text, text), public.naru_log_event(text, jsonb, uuid), public.naru_notify(uuid, text, jsonb),
  public.naru_recompute_cohorts(), public.naru_rebuild_leagues(), public.naru_apply_report_actions(uuid, timestamptz), public.naru_cohort(uuid),
  public.naru_expire_friend_requests(), public.naru_purge_ai_messages() from authenticated;
