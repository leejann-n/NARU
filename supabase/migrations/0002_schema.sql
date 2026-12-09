-- DATA_MODEL.md 전체. 모든 FK는 on delete cascade (탈퇴 즉시 삭제, 증거 사본만 evidence_holds에 남는다).

-- ── 사용자 · 인증 · 동의 ─────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check (char_length(nickname) between 2 and 12 and nickname ~ '^[A-Za-z0-9_가-힣ぁ-んァ-ヶ一-龠ー]+$'),
  country text not null check (country in ('kr', 'jp')),
  native_language text not null check (native_language in ('ko', 'ja')),
  learning_language text not null check (learning_language in ('ko', 'ja')),
  level text not null default 'beginner' check (level in ('beginner', 'elementary_intermediate', 'intermediate_plus')),
  interests text[] not null default '{}',
  can_teach text[] not null default '{}',
  ui_language text not null default 'ko' check (ui_language in ('ko', 'ja')),
  theme text not null default 'system' check (theme in ('system', 'light', 'dark')),
  hide_from_league boolean not null default false,
  is_demo boolean not null default false,
  rp int not null default 0,
  status text not null default 'active' check (status in ('active', 'restricted', 'suspended', 'banned')),
  suspended_until timestamptz,
  created_at timestamptz not null default now(),
  check (native_language <> learning_language)
);
create unique index profiles_nickname_lower_key on public.profiles (lower(nickname));

create table public.private_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  birth_date date not null,
  gender text,
  cohort text not null check (cohort in ('minor', 'adult')),
  cohort_updated_at timestamptz not null default now()
);

create table public.consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('terms', 'privacy', 'overseas_transfer', 'age14', 'voice', 'marketing')),
  version int not null,
  granted_at timestamptz not null default now(),
  withdrawn_at timestamptz
);
create index consents_user_idx on public.consents (user_id, kind);

create table public.legal_documents (
  kind text not null, version int not null, lang text not null check (lang in ('ko', 'ja')),
  body_md text not null, effective_at timestamptz not null default now(),
  primary key (kind, version, lang)
);
create table public.user_roles (
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role = 'admin'),
  primary key (user_id, role)
);
create table public.banned_identities (
  identity_hash text primary key, reason text, created_at timestamptz not null default now()
);

-- ── 오늘의 한 문장 ──────────────────────────────────────
create table public.daily_sentences (
  id uuid primary key default gen_random_uuid(),
  date date not null, language text not null check (language in ('ko', 'ja')),
  text text not null, meaning_ko text not null, meaning_ja text not null, usage_note text,
  example_audio_path text,
  unique (date, language)
);
create table public.recordings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  cohort text not null check (cohort in ('minor', 'adult')),
  source text not null check (source in ('daily', 'mission')),
  source_id text not null,
  language text not null check (language in ('ko', 'ja')),
  audio_path text not null,
  duration_ms int not null check (duration_ms between 500 and 30000),
  visibility text not null default 'evaluators_only' check (visibility in ('evaluators_only', 'all_learners')),
  status text not null default 'pending' check (status in ('pending', 'evaluated', 'hidden')),
  eval_count int not null default 0,
  created_at timestamptz not null default now()
);
create index recordings_owner_idx on public.recordings (owner_id);
create index recordings_queue_idx on public.recordings (language, cohort, status, created_at);
create table public.evaluations (
  id uuid primary key default gen_random_uuid(),
  recording_id uuid not null references public.recordings(id) on delete cascade,
  evaluator_id uuid not null references public.profiles(id) on delete cascade,
  pronunciation int not null check (pronunciation between 1 and 5),
  intonation int not null check (intonation between 1 and 5),
  speed int not null check (speed between 1 and 5),
  naturalness int not null check (naturalness between 1 and 5),
  good_point text check (char_length(good_point) <= 200),
  improve_point text check (char_length(improve_point) <= 200),
  helpful boolean not null default false,
  thanked boolean not null default false,
  created_at timestamptz not null default now(),
  unique (recording_id, evaluator_id)
);

-- ── 학습 ────────────────────────────────────────────────
create table public.missions (
  id uuid primary key default gen_random_uuid(),
  language text not null check (language in ('ko', 'ja')),
  category text not null,
  situation_ko text not null, situation_ja text not null,
  interest_tags text[] not null default '{}',
  min_cohort text not null default 'minor' check (min_cohort in ('minor', 'adult')),
  origin text not null default 'curated' check (origin in ('curated', 'user_question')),
  created_by uuid references public.profiles(id) on delete cascade,
  cohort_scope text not null default 'all' check (cohort_scope in ('all', 'minor', 'adult')),
  created_at timestamptz not null default now(),
  check ((origin = 'curated' and created_by is null and cohort_scope = 'all') or (origin = 'user_question' and created_by is not null and cohort_scope <> 'all'))
);
create table public.mission_completions (
  user_id uuid not null references public.profiles(id) on delete cascade,
  mission_id uuid not null references public.missions(id) on delete cascade,
  kst_date date not null,
  unique (user_id, mission_id, kst_date)
);
create table public.mission_choices (
  id uuid primary key default gen_random_uuid(),
  mission_id uuid not null references public.missions(id) on delete cascade,
  text text not null, naturalness text not null check (naturalness in ('natural', 'stiff', 'awkward')),
  note_ko text, note_ja text
);
create table public.mission_answers (
  id uuid primary key default gen_random_uuid(),
  mission_id uuid not null references public.missions(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete cascade,
  source text not null check (source in ('native', 'ai_example')),
  age_group text not null check (age_group in ('teens', '20s', '30s', '40plus', 'common')),
  text text not null, note text,
  ai_generated boolean not null default false,
  status text not null default 'published' check (status in ('published', 'hidden')),
  created_at timestamptz not null default now(),
  check ((source = 'ai_example' and ai_generated and author_id is null) or (source = 'native' and not ai_generated and author_id is not null))
);
create table public.answer_reactions (
  user_id uuid not null references public.profiles(id) on delete cascade,
  answer_id uuid not null references public.mission_answers(id) on delete cascade,
  kind text not null default 'thanks' check (kind = 'thanks'),
  primary key (user_id, answer_id, kind)
);
create table public.bookmarks (
  user_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null, target_id text not null,
  primary key (user_id, target_type, target_id)
);
create table public.slang_terms (
  id uuid primary key default gen_random_uuid(),
  language text not null check (language in ('ko', 'ja')),
  term text not null, meaning text not null, example text,
  status text not null default 'checking' check (status in ('checking', 'native_verified')),
  ai_generated boolean not null default false
);
create table public.slang_confirmations (
  slang_id uuid not null references public.slang_terms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  primary key (slang_id, user_id)
);

-- ── 보상 ────────────────────────────────────────────────
create table public.ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  currency text not null check (currency in ('token', 'xp', 'rp')),
  amount int not null check (amount <> 0),
  reason text not null,
  target_id text not null check (btrim(target_id) <> ''),
  kst_date date not null,
  note text,
  created_at timestamptz not null default now(),
  constraint ledger_reward_key unique nulls not distinct (user_id, currency, reason, target_id)
);
create index ledger_user_idx on public.ledger (user_id, currency, kst_date);

-- 토큰 잔액은 음수가 될 수 없다 (R4). 행 잠금은 grant_reward가 profiles 행을 for update 로 잡아서 한다. 이 트리거는 마지막 방어선.
create function public.naru_ledger_guard() returns trigger language plpgsql as $$
begin
  if new.currency = 'token' and new.amount < 0 then
    if coalesce((select sum(amount) from public.ledger where user_id = new.user_id and currency = 'token'), 0) + new.amount < 0 then
      raise exception 'naru:insufficient_tokens' using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;
create trigger ledger_guard before insert on public.ledger for each row execute function public.naru_ledger_guard();

-- ── 교류 ────────────────────────────────────────────────
create table public.recommendation_unlocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kst_date date not null, count int not null default 5,
  created_at timestamptz not null default now()
);
create table public.recommendation_views (
  user_id uuid not null references public.profiles(id) on delete cascade,
  kst_date date not null,
  candidate_id uuid not null references public.profiles(id) on delete cascade,
  position int not null,
  unlock_id uuid references public.recommendation_unlocks(id) on delete cascade,
  primary key (user_id, kst_date, candidate_id)
);
create table public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references public.profiles(id) on delete cascade,
  to_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'expired')),
  paid_with_token boolean not null default false,
  created_at timestamptz not null default now(),
  check (from_id <> to_id)
);
create unique index friend_requests_pending_key on public.friend_requests (from_id, to_id) where status = 'pending';
create table public.friendships (
  user_a uuid not null references public.profiles(id) on delete cascade,
  user_b uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'archived')),
  created_at timestamptz not null default now(),
  primary key (user_a, user_b), check (user_a < user_b)
);
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles(id) on delete cascade,
  user_b uuid not null references public.profiles(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  flags jsonb not null default '{}',
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  check (user_a < user_b and sender_id in (user_a, user_b))
);
create index messages_pair_idx on public.messages (user_a, user_b, created_at);
create table public.message_translations (
  message_id uuid not null references public.messages(id) on delete cascade,
  target_lang text not null check (target_lang in ('ko', 'ja')),
  text text not null, ai_generated boolean not null default true check (ai_generated),
  primary key (message_id, target_lang)
);
create table public.ai_characters (
  id uuid primary key default gen_random_uuid(),
  name text not null, language text not null check (language in ('ko', 'ja')),
  persona text not null, cohort_variant text not null check (cohort_variant in ('minor', 'adult', 'all')),
  avatar text
);
create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  character_id uuid not null references public.ai_characters(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  body text not null, correction jsonb,
  ai_generated boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.ai_usage (
  user_id uuid not null references public.profiles(id) on delete cascade,
  kst_date date not null, count int not null default 0,
  primary key (user_id, kst_date)
);

-- ── 리그 ────────────────────────────────────────────────
create table public.leagues (
  id uuid primary key default gen_random_uuid(),
  week_start date not null, cohort text not null check (cohort in ('minor', 'adult')),
  created_at timestamptz not null default now()
);
create table public.league_members (
  league_id uuid not null references public.leagues(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  week_start date not null,
  primary key (league_id, user_id),
  unique (user_id, week_start)
);

-- ── 알림 · 이벤트 ───────────────────────────────────────
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('evaluation_received', 'thanked', 'helpful', 'friend_request', 'friend_accepted', 'moderation_notice', 'appeal_result')),
  payload jsonb not null default '{}',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create table public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete set null,
  name text not null check (name in ('signup_completed', 'daily_recorded', 'mission_completed', 'evaluation_submitted', 'evaluation_received')),
  props jsonb not null default '{}', created_at timestamptz not null default now()
);

-- ── 안전 ────────────────────────────────────────────────
create table public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id), check (blocker_id <> blocked_id)
);
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('user', 'message', 'recording', 'evaluation', 'answer', 'slang')),
  target_id text not null,
  target_user_id uuid references public.profiles(id) on delete cascade,
  reason text not null check (reason in ('illegal_filming', 'sex_solicitation', 'minor_sexual', 'sexual_harassment', 'harassment', 'external_contact', 'impersonation', 'spam', 'other')),
  severity text not null check (severity in ('critical', 'high', 'normal', 'low')),
  detail text not null default '' check (char_length(detail) <= 1000),
  status text not null default 'open' check (status in ('open', 'actioned', 'dismissed')),
  created_at timestamptz not null default now()
);
create index reports_target_idx on public.reports (target_user_id, created_at);
create table public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.profiles(id) on delete set null,
  target_user_id uuid not null references public.profiles(id) on delete cascade,
  report_id uuid references public.reports(id) on delete set null,
  action text not null check (action in ('dismiss', 'warn', 'suspend_7d', 'suspend_30d', 'ban')),
  note text, created_at timestamptz not null default now()
);
create table public.appeals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  action_id uuid references public.moderation_actions(id) on delete set null,
  body text not null check (char_length(body) between 1 and 500),
  status text not null default 'open' check (status in ('open', 'accepted', 'rejected')),
  created_at timestamptz not null default now()
);
-- 증거 보관소: 신고 · 사용자가 지워져도 사본은 남아야 하므로 FK 없음 (사건 종결 1년 뒤 파기)
create table public.evidence_holds (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null,
  snapshot jsonb not null, audio_copy_path text,
  retain_until timestamptz not null default (now() + interval '1 year'),
  created_at timestamptz not null default now()
);

-- ── 뷰 ──────────────────────────────────────────────────
-- 이번 주 XP · 순위(동점 같은 순위). 숨김(G3) 사용자 제외. RPC league_board 만 읽는다(앱 역할 직접 조회 불가).
create view public.league_board_v with (security_invoker = off) as
select lm.league_id, lm.user_id, w.weekly_xp,
       rank() over (partition by lm.league_id order by w.weekly_xp desc)::int as rank
from public.league_members lm
join public.profiles p on p.id = lm.user_id and not p.hide_from_league
cross join lateral (
  select coalesce(sum(l.amount), 0)::int as weekly_xp from public.ledger l
  where l.user_id = lm.user_id and l.currency = 'xp' and l.kst_date >= lm.week_start and l.kst_date < lm.week_start + 7
) w;
-- 국가 합계(G2 · G3): 데모 · 비표시 제외
create view public.country_totals_v with (security_invoker = off) as
select public.naru_week_start() as week_start, c.country,
       coalesce(sum(l.amount), 0)::bigint as total
from (values ('kr'), ('jp')) as c(country)
left join public.profiles p on p.country = c.country and not p.is_demo and not p.hide_from_league
left join public.ledger l on l.user_id = p.id and l.currency = 'xp'
  and l.kst_date >= public.naru_week_start() and l.kst_date < public.naru_week_start() + 7
group by c.country;

-- 앱 역할은 테이블 권한이 하나도 없는 상태에서 시작한다 (0004에서 SELECT만 명시적으로 연다).
revoke all on all tables in schema public from anon, authenticated, public;
revoke all on all sequences in schema public from anon, authenticated, public;
