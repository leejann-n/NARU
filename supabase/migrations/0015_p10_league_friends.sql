-- P10 G-03: 리그 재편성에 "친구 먼저 넣기"를 SQL로 옮긴다 (ADR-017-12 후속).
-- src/core/league.ts buildLeagues 와 같은 규칙 · 같은 tie-break (id 문자열 순서 = C 정렬).
--  1. 친구(friendships active, 차단 쌍 제외)로 이어진 사람들을 묶음으로 만든다.
--  2. 정원 초과 또는 안에 차단 쌍이 낀 묶음은 친구 수 많은 허브부터 친구를 따라가며 정원 안 덩어리로 자른다.
--  3. 큰 묶음부터 리그를 열고 남는 자리는 지난주 평균 XP가 비슷한 묶음으로 채운다. 차단 관계끼리는 같은 리그에 넣지 않는다.

-- 편성안만 계산한다(쓰기 없음). p_users 가 있으면 그 사람들만 대상(테스트용), p_size 가 없으면 정원 상수.
create or replace function public.naru_plan_leagues(p_size int default null, p_users uuid[] default null)
returns table (cohort text, league_no int, user_id uuid)
language plpgsql security definer set search_path = public as $$
#variable_conflict use_column
declare
  size int := coalesce(p_size, public.naru_const_league_size());
  ws date := public.naru_week_start();
  c text; bn int := 0; ln int; hub uuid; chunk uuid[]; i int; f uuid; members uuid[]; seed record; pick record; target float8;
begin
  drop table if exists _lp_pool; drop table if exists _lp_edge; drop table if exists _lp_blk; drop table if exists _lp_bundle; drop table if exists _lp_out;
  create temp table _lp_pool (id uuid primary key, cohort text not null, xp float8 not null, comp text, bundle int) on commit drop;
  create temp table _lp_edge (a uuid not null, b uuid not null) on commit drop;
  create temp table _lp_blk (a uuid not null, b uuid not null) on commit drop;
  create temp table _lp_bundle (id int primary key, cohort text not null, first_id uuid not null, sz int, mean float8, taken boolean not null default false) on commit drop;
  create temp table _lp_out (cohort text, league_no int, user_id uuid) on commit drop;

  insert into _lp_pool (id, cohort, xp, comp)
  select p.id, pp.cohort, coalesce(x.xp, 0)::float8, p.id::text
  from public.profiles p join public.private_profiles pp on pp.user_id = p.id
  left join lateral (select sum(l.amount) xp from public.ledger l
                     where l.user_id = p.id and l.currency = 'xp' and l.kst_date >= ws - 7 and l.kst_date < ws) x on true
  where p.status in ('active', 'restricted') and not p.is_demo and not p.hide_from_league
    and not exists (select 1 from public.league_members m where m.user_id = p.id and m.week_start = ws)
    and (p_users is null or p.id = any (p_users));

  insert into _lp_blk select b.blocker_id, b.blocked_id from public.blocks b where b.blocker_id in (select id from _lp_pool) and b.blocked_id in (select id from _lp_pool);
  insert into _lp_blk select b, a from _lp_blk;
  create index on _lp_blk (a, b);

  -- 친구 간선(같은 그룹 · 차단 쌍 제외), 양방향으로 저장
  insert into _lp_edge
  select f.user_a, f.user_b from public.friendships f
  join _lp_pool pa on pa.id = f.user_a join _lp_pool pb on pb.id = f.user_b and pb.cohort = pa.cohort
  where f.status = 'active' and not exists (select 1 from _lp_blk k where k.a = f.user_a and k.b = f.user_b);
  insert into _lp_edge select b, a from _lp_edge;
  create index on _lp_edge (a, b);

  -- 이어진 사람들(연결 요소): 가장 작은 id 로 라벨 전파
  loop
    update _lp_pool p set comp = m.mc
    from (select e.a as id, min(q.comp) as mc from _lp_edge e join _lp_pool q on q.id = e.b group by e.a) m
    where p.id = m.id and m.mc < p.comp;
    exit when not found;
  end loop;

  foreach c in array array['minor', 'adult'] loop
    ln := 0;
    -- 묶음 만들기: 허브(남은 친구 수 최다, 동률 id 순)부터 친구를 따라가며 정원 안 덩어리로
    update _lp_pool set bundle = null where cohort = c;
    loop
      select q.id into hub from _lp_pool q
      where q.cohort = c and q.bundle is null
      order by (select count(*) from _lp_edge e join _lp_pool r on r.id = e.b and r.bundle is null where e.a = q.id) desc, q.id::text collate "C"
      limit 1;
      exit when hub is null;
      bn := bn + 1;
      chunk := array[hub];
      update _lp_pool set bundle = bn where id = hub;
      insert into _lp_bundle (id, cohort, first_id) values (bn, c, hub);
      i := 1;
      while i <= array_length(chunk, 1) and array_length(chunk, 1) < size loop
        for f in
          select e.b from _lp_edge e join _lp_pool r on r.id = e.b and r.bundle is null
          where e.a = chunk[i]
          order by (select count(*) from _lp_edge e2 join _lp_pool r2 on r2.id = e2.b and r2.bundle is null where e2.a = e.b) desc, e.b::text collate "C"
        loop
          exit when array_length(chunk, 1) >= size;
          continue when exists (select 1 from _lp_blk k where k.a = f and k.b = any (chunk));
          chunk := chunk || f;
          update _lp_pool set bundle = bn where id = f;
        end loop;
        i := i + 1;
      end loop;
    end loop;

    update _lp_bundle b set sz = t.n, mean = t.s / t.n from (select bundle, count(*)::float8 n, sum(xp) s from _lp_pool where cohort = c group by bundle) t where b.id = t.bundle and b.cohort = c;

    -- 리그 열기: 큰 묶음 · 평균 XP 높은 순으로 시드, 남는 자리는 평균 XP 가까운 묶음으로
    loop
      select b.* into seed from _lp_bundle b where b.cohort = c and not b.taken
      order by b.sz desc, b.mean desc, b.first_id::text collate "C" limit 1;
      exit when seed.id is null;
      update _lp_bundle set taken = true where id = seed.id;
      select array_agg(id) into members from _lp_pool where bundle = seed.id;
      loop
        exit when size - array_length(members, 1) <= 0;
        select avg(xp)::float8 into target from _lp_pool where id = any (members);
        select b.* into pick from _lp_bundle b
        where b.cohort = c and not b.taken and b.sz <= size - array_length(members, 1)
          and not exists (select 1 from _lp_pool x join _lp_blk k on k.a = x.id where x.bundle = b.id and k.b = any (members))
        order by abs(b.mean - target), b.sz desc, b.first_id::text collate "C" limit 1;
        exit when pick.id is null;
        update _lp_bundle set taken = true where id = pick.id;
        members := members || (select array_agg(id) from _lp_pool where bundle = pick.id);
      end loop;
      ln := ln + 1;
      insert into _lp_out select c, ln, m from unnest(members) m;
    end loop;
  end loop;

  return query select o.cohort, o.league_no, o.user_id from _lp_out o order by o.cohort, o.league_no, o.user_id;
end $$;

create or replace function public.naru_rebuild_leagues() returns int language plpgsql security definer set search_path = public as $$
declare ws date := public.naru_week_start(); made int := 0; grp record; lg uuid;
begin
  for grp in
    select pl.cohort, pl.league_no, array_agg(pl.user_id) as members
    from public.naru_plan_leagues() pl group by pl.cohort, pl.league_no order by pl.cohort, pl.league_no
  loop
    insert into public.leagues (week_start, cohort) values (ws, grp.cohort) returning id into lg;
    insert into public.league_members (league_id, user_id, week_start) select lg, u, ws from unnest(grp.members) u;
    made := made + 1;
  end loop;
  return made;
end $$;

revoke execute on function public.naru_plan_leagues(int, uuid[]) from public, anon, authenticated;
revoke execute on function public.naru_rebuild_leagues() from public, anon, authenticated;
