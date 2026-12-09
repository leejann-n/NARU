-- 판정 함수는 하나씩. 내부 전용 함수는 PUBLIC · anon · authenticated EXECUTE 없음 (기본 권한을 0001에서 뒤집어 두었다).

-- 그룹(cohort): 생년월일 + 국적으로 서버가 계산 (C2). 다른 사람의 그룹을 앱이 물어볼 수 없도록 내부 전용.
-- 순수 판정: 생년월일 + 기준일만 입력. 국적은 입력이 아니다(ADR-018). tests/cases/cohort.json 과 같은 표.
create function public.naru_cohort_of(p_birth date, p_on date) returns text language sql immutable as $$
  select case when date_part('year', age(p_on, p_birth)) >= public.naru_const_adult_age() then 'adult' else 'minor' end $$;
create function public.naru_cohort(p_user uuid) returns text language sql stable security definer set search_path = public as $$
  select public.naru_cohort_of(pp.birth_date, public.naru_kst_today()) from public.private_profiles pp where pp.user_id = p_user $$;

-- 상호작용 가능? = 같은 그룹 AND 서로 차단 아님 AND 둘 다 active/restricted (C7). TS canInteract 와 같은 표(tests/cases/interact.json).
-- 앱 역할은 자기 자신이 낀 쌍만 물을 수 있다(남의 그룹을 캐내는 통로 차단).
create function public.naru_can_interact(a uuid, b uuid) returns boolean language plpgsql stable security definer set search_path = public as $$
begin
  if a is null or b is null or a = b then return false; end if;
  if auth.uid() is not null and auth.uid() not in (a, b) then return false; end if;
  return exists (
    select 1
    from public.profiles pa join public.private_profiles ca on ca.user_id = pa.id,
         public.profiles pb join public.private_profiles cb on cb.user_id = pb.id
    where pa.id = a and pb.id = b
      and pa.status in ('active', 'restricted') and pb.status in ('active', 'restricted')
      and ca.cohort = cb.cohort
      and not exists (select 1 from public.blocks k where (k.blocker_id = a and k.blocked_id = b) or (k.blocker_id = b and k.blocked_id = a))
  );
end $$;

-- 쓰기 가능한 계정? 모든 쓰기 RPC의 첫 문장. mode: 'active'(기본) · 'new'(프로필 만들기 전 허용) · 'any'(정지 · 영구 정지도 허용: 이의 제기 · 내 데이터 · 탈퇴)
create function public.naru_assert_active(p_mode text default 'active') returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); st text; until_ts timestamptz;
begin
  if uid is null then raise exception 'naru:not_authenticated' using errcode = 'P0001'; end if;
  select status, suspended_until into st, until_ts from public.profiles where id = uid;
  if not found then
    if p_mode = 'new' then return; end if;
    raise exception 'naru:account_not_active' using errcode = 'P0001';
  end if;
  if st = 'suspended' and until_ts is not null and until_ts <= now() then
    update public.profiles set status = 'active', suspended_until = null where id = uid;
    st := 'active';
  end if;
  if p_mode = 'any' then return; end if;
  if st not in ('active', 'restricted') then raise exception 'naru:account_not_active' using errcode = 'P0001'; end if;
end $$;

create function public.naru_is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin') $$;

create function public.naru_balance(p_user uuid, p_currency text default 'token') returns int language sql stable security definer set search_path = public as $$
  select coalesce(sum(amount), 0)::int from public.ledger where user_id = p_user and currency = p_currency $$;

-- ── 내부 전용 ───────────────────────────────────────────
-- 토큰 · XP · RP 지급/차감의 유일한 경로 (R0~R6). 결과: {outcome: granted|capped|duplicate|insufficient|rejected_account, applied}
create function public.grant_reward(p_user uuid, p_currency text, p_amount int, p_reason text, p_target_id text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare st text; applied int := p_amount; earned int; today date := public.naru_kst_today(); inserted uuid; capped boolean := false;
begin
  if p_target_id is null or btrim(p_target_id) = '' then raise exception 'naru:invalid_target_id' using errcode = 'P0001'; end if;
  if p_currency not in ('token', 'xp', 'rp') or p_amount = 0 then raise exception 'naru:invalid_reward' using errcode = 'P0001'; end if;
  select status into st from public.profiles where id = p_user for update;   -- 같은 사용자의 지급을 한 줄로 세운다(행 잠금)
  if not found then raise exception 'naru:invalid_reward' using errcode = 'P0001'; end if;
  if st not in ('active', 'restricted') then return jsonb_build_object('outcome', 'rejected_account', 'applied', 0); end if;
  if exists (select 1 from public.ledger where user_id = p_user and currency = p_currency and reason = p_reason and target_id = p_target_id) then
    return jsonb_build_object('outcome', 'duplicate', 'applied', 0);
  end if;
  if p_currency = 'token' and p_amount > 0 then
    select coalesce(sum(amount), 0) into earned from public.ledger where user_id = p_user and currency = 'token' and amount > 0 and kst_date = today;
    applied := least(p_amount, greatest(public.naru_const_daily_token_earn_cap() - earned, 0));
    capped := applied < p_amount;
    if applied = 0 then return jsonb_build_object('outcome', 'capped', 'applied', 0); end if;
  elsif p_currency = 'token' and p_amount < 0 then
    if public.naru_balance(p_user, 'token') + p_amount < 0 then return jsonb_build_object('outcome', 'insufficient', 'applied', 0); end if;
  end if;
  insert into public.ledger (user_id, currency, amount, reason, target_id, kst_date, note)
  values (p_user, p_currency, applied, p_reason, p_target_id, today, case when capped then 'capped' end)
  on conflict on constraint ledger_reward_key do nothing returning id into inserted;
  if inserted is null then return jsonb_build_object('outcome', 'duplicate', 'applied', 0); end if;
  if p_currency = 'rp' then update public.profiles set rp = rp + applied where id = p_user; end if;
  return jsonb_build_object('outcome', case when capped then 'capped' else 'granted' end, 'applied', applied);
end $$;

create function public.naru_log_event(p_name text, p_props jsonb default '{}', p_user uuid default auth.uid()) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not (p_name = any (public.naru_const_event_names())) then raise exception 'naru:unknown_event' using errcode = 'P0001'; end if;
  insert into public.events (user_id, name, props) values (p_user, p_name, coalesce(p_props, '{}'));
end $$;

create function public.naru_notify(p_user uuid, p_kind text, p_payload jsonb default '{}') returns void
language plpgsql security definer set search_path = public as $$
declare k text;
begin
  if not (p_kind = any (public.naru_const_notification_kinds())) then raise exception 'naru:unknown_notification_kind' using errcode = 'P0001'; end if;
  for k in select jsonb_object_keys(coalesce(p_payload, '{}')) loop
    if lower(regexp_replace(k, '[^A-Za-z0-9]', '', 'g')) = any (public.naru_const_notification_forbidden_keys()) then
      raise exception 'naru:forbidden_payload' using errcode = 'P0001';
    end if;
  end loop;
  insert into public.notifications (user_id, kind, payload) values (p_user, p_kind, coalesce(p_payload, '{}'));
end $$;

-- 매일 00:00 KST: 그룹 재계산 (C3). 미성년 → 성인이 되면 그 사람의 친구 관계는 읽기 전용 보관.
create function public.naru_recompute_cohorts() returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  with changed as (
    update public.private_profiles pp set cohort = public.naru_cohort(pp.user_id), cohort_updated_at = now()
    where pp.cohort <> public.naru_cohort(pp.user_id) returning pp.user_id)
  select count(*) into n from changed;
  update public.friendships f set status = 'archived'
  where f.status = 'active' and (select cohort from public.private_profiles where user_id = f.user_a) <> (select cohort from public.private_profiles where user_id = f.user_b);
  return n;
end $$;

-- 월 00:00 KST: 리그 재편성 (G-03). 같은 그룹 안에서 지난주 XP가 비슷한 사람끼리 30명씩.
-- (친구 먼저 넣기는 src/core/league.ts 규칙 — P10에서 SQL로 옮긴다. ADR-017)
create function public.naru_rebuild_leagues() returns int language plpgsql security definer set search_path = public as $$
declare ws date := public.naru_week_start(); cohort_name text; made int := 0; grp record; lg uuid;
begin
  foreach cohort_name in array array['minor', 'adult'] loop
    for grp in
      select (rn - 1) / public.naru_const_league_size() as bucket, array_agg(user_id order by rn) as members
      from (
        select p.id as user_id, row_number() over (order by coalesce(x.xp, 0) desc, p.id) as rn
        from public.profiles p join public.private_profiles pp on pp.user_id = p.id
        left join lateral (select sum(amount) xp from public.ledger l where l.user_id = p.id and l.currency = 'xp' and l.kst_date >= ws - 7 and l.kst_date < ws) x on true
        where pp.cohort = cohort_name and p.status in ('active', 'restricted') and not p.is_demo
          and not exists (select 1 from public.league_members m where m.user_id = p.id and m.week_start = ws)
      ) t group by 1
    loop
      insert into public.leagues (week_start, cohort) values (ws, cohort_name) returning id into lg;
      insert into public.league_members (league_id, user_id, week_start) select lg, u, ws from unnest(grp.members) u;
      made := made + 1;
    end loop;
  end loop;
  return made;
end $$;

-- 신고 자동 조치 (M1~M3). submit_report가 호출하는 내부 함수. tests/cases/moderation.json 과 같은 결과.
create function public.naru_apply_report_actions(p_target uuid, p_now timestamptz default now()) returns void
language plpgsql security definer set search_path = public as $$
declare crit int; norm int; cur text; r record;
begin
  select status into cur from public.profiles where id = p_target for update;
  if not found then return; end if;
  select count(distinct reporter_id) into crit from public.reports where target_user_id = p_target and severity = 'critical' and status = 'open';
  select count(distinct reporter_id) into norm from public.reports where target_user_id = p_target and severity in ('high', 'normal') and status = 'open'
    and created_at > p_now - make_interval(days => public.naru_const_normal_restrict_window_days());
  if crit >= 1 then
    -- 신고된 콘텐츠 숨김 + 신고자와 자동 차단 + 증거 보존(M5)
    update public.recordings set status = 'hidden' where owner_id = p_target and id::text in (select target_id from public.reports where target_user_id = p_target and severity = 'critical' and target_type = 'recording' and status = 'open');
    update public.messages set hidden = true where sender_id = p_target and id::text in (select target_id from public.reports where target_user_id = p_target and severity = 'critical' and target_type = 'message' and status = 'open');
    update public.mission_answers set status = 'hidden' where author_id = p_target and id::text in (select target_id from public.reports where target_user_id = p_target and severity = 'critical' and target_type = 'answer' and status = 'open');
    for r in select distinct reporter_id from public.reports where target_user_id = p_target and severity = 'critical' and status = 'open' loop
      insert into public.blocks (blocker_id, blocked_id) values (r.reporter_id, p_target) on conflict do nothing;
    end loop;
    for r in select rp.id, rp.target_type, rp.target_id, rp.reason, rp.created_at from public.reports rp
             where rp.target_user_id = p_target and rp.severity = 'critical' and rp.status = 'open'
               and not exists (select 1 from public.evidence_holds eh where eh.report_id = rp.id) loop
      insert into public.evidence_holds (report_id, snapshot, audio_copy_path)
      select r.id,
             jsonb_build_object('target_type', r.target_type, 'target_id', r.target_id, 'reason', r.reason, 'reported_at', r.created_at,
               'recording', (select to_jsonb(rec) from public.recordings rec where r.target_type = 'recording' and rec.id::text = r.target_id),
               'message', (select to_jsonb(m) from public.messages m where r.target_type = 'message' and m.id::text = r.target_id)),
             (select audio_path from public.recordings rec where r.target_type = 'recording' and rec.id::text = r.target_id);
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

revoke execute on function public.grant_reward(uuid, text, int, text, text), public.naru_log_event(text, jsonb, uuid), public.naru_notify(uuid, text, jsonb),
  public.naru_recompute_cohorts(), public.naru_rebuild_leagues(), public.naru_apply_report_actions(uuid, timestamptz), public.naru_cohort(uuid),
  public.naru_cohort_of(date, date)
  from public, anon, authenticated;
-- RLS 정책 · RPC가 쓰는 판정 함수만 앱 역할에 연다
grant execute on function public.naru_can_interact(uuid, uuid), public.naru_is_admin(), public.naru_assert_active(text), public.naru_kst_today(), public.naru_week_start(date) to authenticated;
