-- P04: 설정 변경 RPC · 재가입 차단 확장(소셜 provider sub 해시 + HMAC 소금) · 신원 없는 가입 거절.

-- 서버 전용 비밀(소금). 앱 역할은 어떤 권한도 없다 (정책 없음 + revoke).
create table public.naru_server_secrets (name text primary key, value bytea not null);
alter table public.naru_server_secrets enable row level security;
revoke all on public.naru_server_secrets from anon, authenticated;
insert into public.naru_server_secrets (name, value) values ('identity_salt', extensions.gen_random_bytes(32));

-- 신원 해시: HMAC-SHA256(소금, 종류 || ':' || 값). 종류 = 'email' 또는 provider 이름(apple · google · email …).
create function public.naru_identity_hash(p_kind text, p_value text) returns text language sql stable security definer set search_path = public as $$
  select encode(extensions.hmac(convert_to(p_kind || ':' || lower(p_value), 'utf8'), (select value from public.naru_server_secrets where name = 'identity_salt'), 'sha256'), 'hex') $$;

-- 한 계정의 모든 신원 해시: 이메일(있으면) + 연결된 소셜 identity의 provider sub.
create function public.naru_identity_hashes(p_user uuid) returns text[] language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(distinct h), '{}') from (
    select public.naru_identity_hash('email', u.email) as h from auth.users u where u.id = p_user and u.email is not null and u.email <> ''
    union all
    select public.naru_identity_hash('sub:' || i.provider, i.provider_id) from auth.identities i where i.user_id = p_user and i.provider <> 'email' and i.provider_id is not null
  ) s $$;

create function public.naru_ban_identities(p_user uuid, p_reason text) returns void language sql security definer set search_path = public as $$
  insert into public.banned_identities (identity_hash, reason) select unnest(public.naru_identity_hashes(p_user)), p_reason on conflict do nothing $$;

create or replace function public.complete_profile(p_nickname text, p_country text, p_native_language text, p_level text, p_interests text[], p_can_teach text[],
  p_birth_date date, p_gender text, p_ui_language text, p_consents jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); learning text; age_years int; idents text[]; k text; w text; c jsonb;
begin
  perform public.naru_assert_active('new');
  if exists (select 1 from public.profiles where id = uid) then raise exception 'naru:profile_exists' using errcode = 'P0001'; end if;
  idents := public.naru_identity_hashes(uid);
  if coalesce(array_length(idents, 1), 0) = 0 then raise exception 'naru:identity_unavailable' using errcode = 'P0001'; end if;   -- 이메일도 소셜 ID도 없으면 재가입 차단을 보장할 수 없다
  if exists (select 1 from public.banned_identities where identity_hash = any(idents)) then raise exception 'naru:banned_identity' using errcode = 'P0001'; end if;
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

create or replace function public.admin_decide(p_report uuid, p_action text, p_note text) returns jsonb language plpgsql security definer set search_path = public as $$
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
      perform public.naru_ban_identities(rep.target_user_id, rep.reason);   -- 재가입 차단: 이메일 + 소셜 sub 해시
    end if;
  end if;
  perform public.naru_notify(rep.target_user_id, 'moderation_notice', jsonb_build_object('action', p_action));
  return jsonb_build_object('ok', true);
end $$;

-- ── 설정 변경 (A-04 · A-05 · G-07): profiles 직접 쓰기 권한이 없으므로 허용 목록 RPC 하나로만 바꾼다 ─────
-- 국적 · 생년월일 · 성별 · 닉네임 · 그룹은 가입 후 변경 불가(C1): 시도하면 immutable_field.
create function public.update_my_settings(p_patch jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); k text; v jsonb; el jsonb; native text;
begin
  perform public.naru_assert_active();
  if p_patch is null or jsonb_typeof(p_patch) <> 'object' then raise exception 'naru:invalid_setting' using errcode = 'P0001'; end if;
  for k, v in select * from jsonb_each(p_patch) loop
    if k in ('country', 'birth_date', 'gender', 'nickname', 'cohort', 'learning_language') then raise exception 'naru:immutable_field' using errcode = 'P0001'; end if;
    if k = 'theme' then if jsonb_typeof(v) <> 'string' or (v #>> '{}') not in ('system', 'light', 'dark') then raise exception 'naru:invalid_setting' using errcode = 'P0001'; end if;
    elsif k in ('ui_language', 'native_language') then if jsonb_typeof(v) <> 'string' or (v #>> '{}') not in ('ko', 'ja') then raise exception 'naru:invalid_setting' using errcode = 'P0001'; end if;
    elsif k = 'level' then if jsonb_typeof(v) <> 'string' or (v #>> '{}') not in ('beginner', 'elementary_intermediate', 'intermediate_plus') then raise exception 'naru:invalid_setting' using errcode = 'P0001'; end if;
    elsif k = 'hide_from_league' then if jsonb_typeof(v) <> 'boolean' then raise exception 'naru:invalid_setting' using errcode = 'P0001'; end if;
    elsif k in ('interests', 'can_teach') then
      if jsonb_typeof(v) <> 'array' or jsonb_array_length(v) > 30 then raise exception 'naru:invalid_setting' using errcode = 'P0001'; end if;
      for el in select * from jsonb_array_elements(v) loop
        if jsonb_typeof(el) <> 'string' or char_length(el #>> '{}') not between 1 and 40 then raise exception 'naru:invalid_setting' using errcode = 'P0001'; end if;
      end loop;
    else raise exception 'naru:invalid_setting' using errcode = 'P0001';
    end if;
  end loop;
  native := coalesce(p_patch->>'native_language', (select native_language from public.profiles where id = uid));
  update public.profiles set
    theme = coalesce(p_patch->>'theme', theme),
    ui_language = coalesce(p_patch->>'ui_language', ui_language),
    level = coalesce(p_patch->>'level', level),
    hide_from_league = coalesce((p_patch->>'hide_from_league')::boolean, hide_from_league),
    interests = case when p_patch ? 'interests' then array(select jsonb_array_elements_text(p_patch->'interests')) else interests end,
    can_teach = case when p_patch ? 'can_teach' then array(select jsonb_array_elements_text(p_patch->'can_teach')) else can_teach end,
    native_language = native,
    learning_language = case native when 'ko' then 'ja' else 'ko' end   -- C9: 배우는 언어는 모국어의 반대, 자동
  where id = uid;
  return (select to_jsonb(p) - 'is_demo' from public.profiles p where p.id = uid);
end $$;

-- ── 권한 ───────────────────────────────────────────────
grant execute on function public.update_my_settings(jsonb) to authenticated;
revoke execute on function public.naru_identity_hash(text, text), public.naru_identity_hashes(uuid), public.naru_ban_identities(uuid, text) from public, anon, authenticated;
revoke execute on function public.update_my_settings(jsonb) from public, anon;
