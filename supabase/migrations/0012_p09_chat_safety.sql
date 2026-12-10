-- P09 (X-09): 연락처 · 외부 메신저 · 링크 감지를 SQL로 완성한다. src/core/chatSafety.ts와 같은 규칙, 같은 케이스표(tests/cases/chat-safety.json).
-- 한쪽을 고치면 다른 쪽도 고친다(케이스표 테스트가 둘 다 읽는다).

create function public.naru_contact_kinds(p_text text) returns text[] language plpgsql immutable set search_path = public, pg_catalog as $$
declare
  t text := normalize(coalesce(p_text, ''), NFKC);   -- 전각 숫자 · 기호를 반각으로
  kinds text[] := '{}';
  norm text;
  run text;
  no_email text;
  brands constant text := '(?:카카오톡|카톡|카카오|인스타그램|인스타|텔레그램|디스코드|트위터|instagram|insta|telegram|discord|kakaotalk|kakao|twitter|インスタ|ツイッター)';
  with_line constant text := '(?:' || brands || '|line|라인|ライン)';
  id_token constant text := '@?[A-Za-z0-9._-]{3,}';
  id_like3 constant text := '@?(?=[A-Za-z0-9._-]*[0-9_.])[A-Za-z0-9._-]{3,}';
  id_like4 constant text := '@?(?=[A-Za-z0-9._-]*[0-9_.])[A-Za-z0-9._-]{4,}';
begin
  -- 전화번호: 한글 숫자를 바꾸고, 날짜 · 시각은 끊은 뒤, 숫자 덩어리가 9자리 이상이면 전화번호
  norm := translate(t, '공영일이삼사오육칠팔구', '00123456789');
  norm := regexp_replace(norm, '[0-9]{4}[-./][0-9]{1,2}[-./][0-9]{1,2}|[0-9]{1,2}:[0-9]{2}(?::[0-9]{2})?', ' | ', 'g');
  for run in select m[1] from regexp_matches(norm, '([0-9](?:[[:space:]().-]*[0-9])+)', 'g') as m loop
    if char_length(regexp_replace(run, '[^0-9]', '', 'g')) >= 9 then kinds := array_append(kinds, 'phone'::text); exit; end if;
  end loop;
  -- 이메일
  if t ~ '[A-Za-z0-9_.+-]+@[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)+' then kinds := array_append(kinds, 'email'::text); end if;
  -- 링크 (이메일 도메인이 또 잡히지 않게 이메일을 지운 뒤)
  no_email := regexp_replace(t, '[A-Za-z0-9_.+-]+@[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)+', ' ', 'g');
  if no_email ~* '(?:https?://|www\.)[^[:space:]]+|(?<![A-Za-z0-9_])[a-z0-9-]+\.(?:com|net|org|kr|jp|xyz|app|dev|link|info|biz)(?![A-Za-z0-9_])' then kinds := array_append(kinds, 'url'::text); end if;
  -- 메신저 ID
  if t ~* (with_line || '[[:space:]]*(?:id|아이디|アイディー)[[:space:]]*[:：]?[[:space:]]*' || id_token)
     or t ~* (with_line || '[[:space:]]*[:：@]' || id_like3)
     or t ~ ('(?:카카오톡|카톡|카카오|인스타그램|인스타|텔레그램|디스코드|インスタ|ライン)[[:space:]]+' || id_like4)
     or t ~ '(?:^|[[:space:]])@[A-Za-z0-9._]{3,}' then
    kinds := array_append(kinds, 'messenger'::text);
  end if;
  return kinds;
end $$;

create function public.naru_chat_safety(p_text text, p_cohort text) returns text language sql immutable set search_path = public, pg_catalog as $$
  select case when cardinality(public.naru_contact_kinds(p_text)) = 0 then 'allow' when p_cohort = 'minor' then 'block' else 'warn' end
$$;

-- send_message: 임시 정규식을 정식 함수로 교체 (미성년 전송 차단 C6 · X7). 성인의 경고는 보내기 전 화면(UX)이 맡는다.
create or replace function public.send_message(p_friend uuid, p_body text) returns uuid language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); me record; mid uuid;
begin
  perform public.naru_assert_active();
  select p.status, pp.cohort into me from public.profiles p join public.private_profiles pp on pp.user_id = p.id where p.id = uid;
  if me.status = 'restricted' then raise exception 'naru:restricted' using errcode = 'P0001'; end if;
  if not public.naru_can_interact(uid, p_friend) then raise exception 'naru:cannot_interact' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.friendships where user_a = least(uid, p_friend) and user_b = greatest(uid, p_friend) and status = 'active') then raise exception 'naru:not_friends' using errcode = 'P0001'; end if;
  if btrim(coalesce(p_body, '')) = '' or char_length(p_body) > 1000 then raise exception 'naru:invalid_message' using errcode = 'P0001'; end if;
  if public.naru_chat_safety(p_body, me.cohort) = 'block' then raise exception 'naru:contact_blocked' using errcode = 'P0001'; end if;
  insert into public.messages (user_a, user_b, sender_id, body) values (least(uid, p_friend), greatest(uid, p_friend), uid, p_body) returning id into mid;
  return mid;
end $$;

-- 내부 함수는 앱 역할이 직접 부르지 못하게 한다(0008 방식).
revoke all on function public.naru_contact_kinds(text), public.naru_chat_safety(text, text) from public, anon, authenticated;
