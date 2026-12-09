-- P04: 가입 화면의 닉네임 중복 확인. 대소문자 무시(C10). 프로필 만들기 전(new)에도 부를 수 있다. 결과는 true/false 뿐이다.
create function public.is_nickname_taken(p_nickname text) returns boolean language plpgsql stable security definer set search_path = public as $$
begin
  perform public.naru_assert_active('new');
  return exists (select 1 from public.profiles where lower(nickname) = lower(p_nickname));
end $$;
revoke execute on function public.is_nickname_taken(text) from public, anon;
grant execute on function public.is_nickname_taken(text) to authenticated;
