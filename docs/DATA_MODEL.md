# NARU — 데이터 모델

> 모든 public 테이블 RLS on. 규칙이 걸린 쓰기(토큰 · 한도 · 평가 · 친구 · 메시지 · 신고 · 제재)는 **직접 INSERT 금지 → RPC만**.
> 판정 함수는 하나씩만 둔다: `naru_can_interact(a,b)`, `naru_assert_active()`, `naru_is_admin()`.
> 토큰 · XP · RP 지급과 차감은 내부 함수 `grant_reward` 하나만 거친다(RULES R0). **내부 전용 함수**는 `PUBLIC` · `anon` · `authenticated`의 EXECUTE를 revoke하고 다른 RPC 안에서만 호출한다.

## 사용자 · 인증 · 동의

| 테이블 | 주요 컬럼 | 접근 |
|---|---|---|
| `profiles` | id(=auth.uid) · nickname(**`unique index on lower(nickname)`**, 2~12자 · 허용 문자 · 금칙어 — RULES 2장) · country(kr/jp) · native_language(기본값=국적 언어, 변경 가능) · learning_language(**모국어의 반대로 서버가 자동 지정**, 클라이언트 값 무시) · level(`beginner`/`elementary_intermediate`/`intermediate_plus`) · interests[] · can_teach[] · ui_language · theme · hide_from_league · is_demo · rp · status(active/restricted/suspended/banned) · suspended_until · created_at | 공개 필드만, `naru_can_interact` 통과한 상대만 |
| `private_profiles` | user_id · birth_date · gender · cohort(minor/adult) · cohort_updated_at | **본인만** (cohort는 서버만 씀) |
| `consents` | id · user_id · kind(terms/privacy/overseas_transfer/age14/voice/marketing) · version · granted_at · withdrawn_at | 본인 조회, 쓰기는 RPC |
| `legal_documents` | kind · version · lang · body_md · effective_at | 모두 조회 |
| `user_roles` | user_id · role(admin) | 관리자만 |
| `banned_identities` | identity_hash(email/provider sub) · reason · created_at | 서버만 |

## 오늘의 한 문장

| 테이블 | 주요 컬럼 |
|---|---|
| `daily_sentences` | id · date(KST) · language · text · meaning_ko · meaning_ja · usage_note · example_audio_path(nullable) |
| `recordings` | id · owner_id · cohort(제출 시 고정) · source(daily/mission) · source_id · language · audio_path · duration_ms · visibility · status(pending/evaluated/hidden) · eval_count · created_at |
| `evaluations` | id · recording_id · evaluator_id · pronunciation · intonation · speed · naturalness · good_point · improve_point · helpful(bool) · thanked(bool) · created_at · UNIQUE(recording_id, evaluator_id) |

## 학습

| 테이블 | 주요 컬럼 |
|---|---|
| `missions` | id · language · category · situation_ko · situation_ja · interest_tags[] · min_cohort(minor/adult, 성인 지향 필터 L3) · **origin(curated/user_question)** · **created_by**(curated=null) · **cohort_scope(all/minor/adult)** — curated=`all`, user_question=작성자 그룹(같은 그룹에만 "답변이 필요한 상황"으로 노출, RULES L4). user_question은 선택지 없이 상황 문장만 가진다 |
| `mission_completions` | user_id · mission_id · kst_date · UNIQUE(user_id, mission_id, kst_date). 연속 학습 · 오늘 할 일 계산용(RULES L5 · H4) |
| `mission_choices` | id · mission_id · text · naturalness(natural/stiff/awkward) · note_ko · note_ja |
| `mission_answers` | id · mission_id · author_id(null=AI) · source(native/ai_example) · age_group · text · note · ai_generated · status · created_at |
| `answer_reactions` | user_id · answer_id · kind(thanks) · UNIQUE |
| `bookmarks` | user_id · target_type · target_id · UNIQUE |
| `slang_terms` | id · language · term · meaning · example · status(checking/native_verified) · ai_generated |
| `slang_confirmations` | slang_id · user_id · UNIQUE |

## 교류

| 테이블 | 주요 컬럼 |
|---|---|
| `recommendation_views` | user_id · kst_date · candidate_id · position · unlock_id(null=무료, 아니면 `recommendation_unlocks.id`) |
| `recommendation_unlocks` | id · user_id · kst_date · count(=5) · created_at — 토큰 차감의 `target_id` |
| `friend_requests` | id · from_id · to_id · status(pending/accepted/rejected/expired) · paid_with_token · created_at |
| `friendships` | user_a · user_b (a<b) · status(active/archived) · created_at |
| `messages` | id · user_a · user_b · sender_id · body · flags(jsonb: contact_detected 등) · hidden · created_at |
| `message_translations` | message_id · target_lang · text · ai_generated(true) |
| `ai_characters` | id · name · language · persona · cohort_variant(minor/adult/all) · avatar |
| `ai_messages` | id · user_id · character_id · role · body · correction(jsonb) · ai_generated · created_at (30일 후 삭제) |
| `ai_usage` | user_id · kst_date · count |

## 보상 · 리그

| 테이블 | 주요 컬럼 |
|---|---|
| `ledger` | id · user_id · currency(token/xp/rp) · amount · reason · **target_id(text NOT NULL)** · kst_date · note · created_at · **UNIQUE NULLS NOT DISTINCT (user_id, currency, reason, target_id)**. target_id 값 규칙은 RULES R1. 쓰기는 `grant_reward`만 |
| `leagues` | id · week_start · cohort · created_at |
| `league_members` | league_id · user_id · UNIQUE(week_start 기준 1개) |
| 뷰 `league_board_v` | league_id · user_id · weekly_xp · rank(동점 같은 순위). RPC `league_board`가 이 뷰를 읽는다 |
| 뷰 `country_totals_v` | week_start · country · total (데모 · 비표시 제외) |

## 알림 (H-03)

| 테이블 | 주요 컬럼 | 접근 |
|---|---|---|
| `notifications` | id · user_id · kind(`evaluation_received`/`thanked`/`helpful`/`friend_request`/`friend_accepted`/`moderation_notice`/`appeal_result`) · payload jsonb · read_at · created_at | **본인만** 조회 · 읽음 처리(RPC). 쓰기는 `naru_notify`만. payload에 비공개 값 금지(RULES N4) |

## 안전

| 테이블 | 주요 컬럼 |
|---|---|
| `blocks` | blocker_id · blocked_id · created_at |
| `reports` | id · reporter_id · target_type · target_id · target_user_id · reason · severity(critical/high/normal/low) · detail · status(open/actioned/dismissed) · created_at |
| `moderation_actions` | id · admin_id · target_user_id · report_id · action(dismiss/warn/suspend_7/suspend_30/ban) · note · created_at |
| `appeals` | id · user_id · action_id · body · status · created_at |
| `evidence_holds` | id · report_id · snapshot(jsonb) · audio_copy_path · retain_until | 관리자만 |
| `events` | id · user_id · name · props · created_at | 지표용 최소 이벤트 |

## RPC 목록

| 함수 | 규칙 |
|---|---|
| `complete_profile(...)` | A-01 · A-02 · C2 (그룹 계산) · C9 · C10. 이벤트 `signup_completed` |
| `demo_browse(section)` | **A-09 데모 조회 전용**. `anon` 실행 허용(유일한 예외). `is_demo` 데이터만 반환하고 실제 사용자 · `private_profiles` · 그룹은 읽지 않는다. 쓰기 없음(STABLE). section = home · learn · exchange · league · my |
| `record_consent(kind, version)` / `withdraw_consent(kind)` | K1 · K4 |
| `submit_recording(...)` | V1 · K. 이벤트 `daily_recorded`(source=daily) · `mission_completed`(source=mission) |
| `evaluation_queue()` | V2 · C4 · 정렬 |
| `submit_evaluation(...)` | V2 · V3 · R1 · R2 · XP. 이벤트 `evaluation_submitted` · `evaluation_received`. 알림 `evaluation_received` |
| `react_to_evaluation(id, helpful, thanked)` | RP · 토큰. 알림 `helpful` · `thanked` |
| `get_audio_url(recording_id)` | V4 |
| `delete_recording(recording_id)` | V5 |
| `submit_mission_answer(...)` / `react_answer(...)` | XP · 토큰 · RP. 직접 쓰기 제출이 `mission_completions`를 만들고 이벤트 `mission_completed` 기록. `react_answer`는 알림 `thanked` |
| `ask_natives(text, language)` | X-07 "원어민에게 물어보기" → `origin=user_question`, `cohort_scope`=내 그룹인 미션 생성 (RULES L4) |
| `confirm_slang(slang_id)` | L-10. 모국어 사용자 · 1인 1회(`slang_confirmations`), 3명이면 `native_verified` |
| `list_notifications()` / `mark_notifications_read(ids)` | H-03. 본인 것만. 안 읽은 수는 `list_notifications` 응답에 포함 |
| `get_recommendations()` / `unlock_more_recommendations()` | X1~X3 · C4 · R3 |
| `send_friend_request(to)` / `respond_friend_request(id, accept)` | X4 · X5 · C4 · R3. 알림 `friend_request` · `friend_accepted` |
| `send_message(friend, body)` | X5~X7 · C4 · C6 |
| `league_board(scope)` | G1~G5 · C4 |
| `block_user` / `unblock_user` | S1 |
| `submit_report(target_type, target_id, reason, detail)` | M1~M4 |
| `admin_queue()` / `admin_decide(report_id, action, note)` | `naru_is_admin`. 결정 시 피신고자에게 알림 `moderation_notice`. `admin_queue`는 미처리 수(대기열 배지)도 반환 |
| `submit_appeal(body)` / `admin_resolve_appeal(id, decision)` | 결과는 알림 `appeal_result` |
| `export_my_data()` | K5 |
| `delete_my_account()` (Edge Function 경유) | S-04 · M5 |

### 내부 전용 함수 (anon · authenticated EXECUTE revoke)

| 함수 | 하는 일 |
|---|---|
| `grant_reward(user, currency, amount, reason, target_id)` | **토큰 · XP · RP 지급 · 차감의 유일한 경로.** R1 중복 방지 · R2 일 상한 · R3 잔액 · R6 정지 거부. 다른 RPC 안에서만 호출 |
| `naru_log_event(name, props, user_id default auth.uid())` | `events` 기록(RULES E1 · E2). 개인정보 금지 |
| `naru_notify(user, kind, payload)` | `notifications` 쓰기(RULES N1) |
| `naru_recompute_cohorts()` | 매일 00:00 KST 그룹 재계산 (C3). **pg_cron이 직접 호출** |
| `naru_rebuild_leagues()` | 월 00:00 KST 리그 재편성 (G-03). **pg_cron이 직접 호출** |

## Edge Functions (비밀키 필요한 일만)

| 함수 | 하는 일 |
|---|---|
| `ai-chat` | AI 캐릭터 응답 + 교정 (Claude API), 상한 · 그룹별 페르소나 |
| `ai-translate` | 메시지 번역, 캐시 |
| `delete-account` | Storage 음성 삭제, 증거 사본 처리, auth 사용자 삭제 |

> Edge Function은 위 3개뿐이다. 그룹 재계산 · 리그 재편성 · 친구 신청 7일 만료 · AI 대화 30일 삭제는 **pg_cron이 SQL 함수를 직접 호출**한다.

## Storage
- `recordings` (비공개): `{user_id}/{recording_id}.m4a`, 본인 업로드만, 재생은 서명 URL(10분)
- `evidence` (비공개, 관리자만)
- `content` (공개 읽기): 오늘의 한 문장 예시 음성, AI 캐릭터 아바타

## Integration 테스트 4개
1. R-03 같은 보상 키 동시 2회 → ledger 1행
2. R-05 잔액 3에서 유료 신청 → 예외, 변화 없음 (+ `anon` · `authenticated`가 `grant_reward`를 호출하면 권한 오류)
3. S-09 미성년 ↔ 성인: 추천 · 신청 · 메시지 · 평가 · 녹음 재생 · 리그 RPC 전부 거부/빈 결과
4. S-06 서로 다른 신고자 2명의 중대 신고 → 피신고자 suspended, 콘텐츠 hidden, evidence_holds 생성
