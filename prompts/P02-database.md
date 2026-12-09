# P2 — DB · RLS · RPC + Integration 테스트

docs/DATA_MODEL.md, docs/RULES.md, src/core/를 읽어. P1 규칙을 **서버에서 똑같이** 강제한다.

## 할 일
1. `supabase/migrations/` 순서대로:
   - `0001_constants.sql` — `naru_const_*()` (constants.ts와 같은 값)
   - `0002_schema.sql` — DATA_MODEL.md 전체 테이블(`notifications` · `mission_completions` · `recommendation_unlocks` 포함), `on delete cascade`, 체크 제약, **ledger `target_id text NOT NULL` + UNIQUE `NULLS NOT DISTINCT`**, 잔액 음수 방지, `unique index on lower(nickname)`, 뷰는 `league_board_v` · `country_totals_v`
   - `0003_core_functions.sql` — `naru_cohort`, `naru_can_interact`(active · restricted 통과), `naru_assert_active`, `naru_is_admin`, `naru_balance` + **내부 전용 함수** `grant_reward` · `naru_log_event` · `naru_notify` · `naru_recompute_cohorts` · `naru_rebuild_leagues` (`PUBLIC` · `anon` · `authenticated` EXECUTE revoke)
   - `0004_rls.sql` — 모든 테이블 RLS on. `private_profiles` · `consents` 본인만. `profiles` 조회는 `naru_can_interact` 통과 상대만(본인 제외). 관리자 테이블은 `naru_is_admin`.
   - `0005_rpc.sql` — DATA_MODEL.md RPC 전부(`demo_browse` · `confirm_slang` · `ask_natives` · 알림 RPC 포함). `security definer`, `set search_path = public`, 첫 줄 `naru_assert_active()`(읽기 전용 제외), 상호작용은 `naru_can_interact`만. **토큰 · XP · RP는 `grant_reward`만 호출**, target_id는 RULES R1 표. 이벤트 5종은 해당 RPC 안에서 `naru_log_event`. `demo_browse`만 `anon` 실행 허용(`is_demo` 데이터만).
   - `0006_storage.sql` — `recordings`(비공개, 본인 경로 업로드만), `evidence`(관리자만), `content`(공개 읽기)
   - `0007_cron.sql` — pg_cron이 **SQL 함수를 직접 호출**: 매일 00:00 KST `naru_recompute_cohorts()`, 월 00:00 KST `naru_rebuild_leagues()`, 친구 신청 7일 만료, AI 대화 30일 삭제 (Edge Function 아님)
2. `supabase/seed.sql` — 모든 데모 계정 `is_demo=true`:
   - 성인: 한 · 일 각 8명 / 미성년: 한 · 일 각 4명 (그룹 분리 테스트용)
   - 테스트 관리자 1명 (`user_roles`)
   - 오늘의 한 문장 30일(한 · 일), 미션 30개(카테고리 고르게, 일부 `min_cohort=adult`), 연령대별 답변(원어민 + AI 예시), 신조어 12개, AI 캐릭터 4명(미성년용 변형 포함), 약관 초안 버전 1
   - 실제 음성 파일 없음
3. Integration 테스트 4개 (`tests/integration/`, 로컬 DB, `pg`):
   - R-03 같은 보상 키 동시 2회 → ledger 1행 (target_id NULL 시도는 거부)
   - R-05 잔액 3에서 유료 신청 → 예외, 변화 없음 (+ `authenticated`가 `grant_reward` 호출 → 권한 오류)
   - S-09 미성년 · 성인 계정으로 추천 · 신청 · 메시지 · 평가 대기열 · 녹음 URL · 리그 RPC 전부 거부/빈 결과
   - S-06 서로 다른 신고자 2명 중대 신고 → suspended, 콘텐츠 hidden, evidence_holds 생성
4. `tests/cases/*.json`을 SQL 함수로도 돌리는 테스트 — TS와 결과 일치.
5. `src/lib/supabase.ts` + 타입 생성(`supabase gen types typescript --local`).

## 완료 기준
- `supabase db reset` 성공, typecheck · lint · test 통과.
- RLS 꺼진 public 테이블 0개, `naru_assert_active` 없는 쓰기 RPC 0개 — 쿼리/grep 결과로 보여 줘.
- 내부 전용 함수 5개에 `anon` · `authenticated` EXECUTE가 없음(`has_function_privilege`), `ledger.target_id` NOT NULL, `demo_browse`가 `is_demo` 외 행을 반환하지 않음을 쿼리로 보여 줘.
- service_role 키가 `src/` · `app/`에 없음을 grep으로.
