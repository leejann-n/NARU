# NARU — 핵심 설계 결정 (ADR)

> 상세 기술 기록. 제출용 의사결정은 루트 DECISION.md

> 결정을 바꾸려면 새 ADR을 추가하고 상태를 바꾼다. 코드만 바꾸지 않는다.
> ADR-001~005는 기획서 18쪽, 006 이후는 개발 준비 단계에서 확정한 것.

## ADR-001 보상은 한 번만
- 문제: 보상을 여러 번 받을 수 있다.
- 결정: 같은 (사람 · 종류 · 사유 · 대상)은 한 번만. DB UNIQUE + RPC.
- 확인: Unit · Integration (R-03)

## ADR-002 목소리는 민감한 정보다
- 결정: 공개 범위 기본값 "평가자에게만", 언제든 삭제. 비공개 버킷 + 서명 URL. 첫 녹음 전 음성 동의. 음성은 AI로 보내지 않는다.
- 확인: E2E (D-03, D-05, A-07)

## ADR-003 차단은 모든 곳에서 같은 규칙
- 결정: 추천 · 평가 · 메시지 · 리그 모두 같은 함수. ADR-008로 확장: `canInteract`(차단 + 그룹 + 계정 상태).
- 확인: Unit (S-02)

## ADR-004 가짜 원어민은 신뢰를 깬다
- 결정: 데모 · AI 표시 강제, AI는 원어민처럼 안 보임. ADR-011로 구체화.
- 확인: E2E (S-05, L-06, X-07)

## ADR-005 언어교환이 만남 앱이 되지 않게
- 결정: 배우는 언어로만 추천, 외모 · 나이 · 성별 안 씀 (나이 · 성별은 본인만). 리그 프로필은 눌리지 않음. 프로필 사진은 출시 범위 밖.
- 확인: Unit · E2E (X-01, X-02, A-03)

## ADR-006 규칙은 한 곳에
- 결정: 숫자는 `docs/RULES.md` → `src/core/constants.ts` 하나. 서버는 같은 규칙을 RLS · RPC로 재검사. 같은 케이스표(`tests/cases/*.json`)로 TS · SQL 양쪽 테스트.

## ADR-007 10대 가입 허용, 만 14세 이상
- 날짜: 2026-12-09 · 상태: 채택
- 문제: 기획서는 "베타는 성인만"이었지만, 10대도 언어교환 수요가 크다.
- 결정: 만 14세 이상 가입 허용(14세 미만은 보호자 동의 절차를 두지 않기 위해 불가). 생년월일 필수 · 본인만 열람 · 본인 수정 불가.
- 대안과 버린 이유: 성인만 → 10대 수요 포기 / 14세 미만 허용 → 보호자 동의 절차와 책임이 커짐.

## ADR-008 미성년 · 성인 그룹 완전 분리
- 상태: 채택
- 문제: 비목표 "미성년자와 성인의 1:1 연결"을 막아야 한다.
- 결정: 서버가 계산한 그룹(국적과 관계없이 만 19세 기준 — ADR-018)이 다르면 추천 · 신청 · 채팅 · 음성 평가 · 리그 목록 · 프로필 열람 모두 불가. 판정은 `canInteract` / `naru_can_interact` 하나. 1:1이 아닌 콘텐츠(미션 답변 · 신조어 · 국가 합계)만 그룹을 넘는다. 미성년 채팅은 링크 · 연락처 차단.
- 대안과 버린 이유: 미성년 녹음을 성인이 평가 → 평가 코멘트가 1:1 접촉 통로가 될 수 있음.
- 확인: Unit · Integration · E2E (S-09)

## ADR-009 동의는 기록하고, 녹음 직전에 다시 묻는다
- 결정: 가입 필수 동의 4종 + 선택 1종, 음성 동의는 첫 녹음 직전. 모든 동의는 버전과 함께 기록, 철회 가능.
- 확인: Unit · E2E (A-07)

## ADR-010 로그인은 Google · Apple · 이메일
- 결정: Supabase Auth. iOS 규정상 Google을 제공하면 Apple도 제공. 이메일은 인증 메일 필수. 영구 정지 계정은 식별자 해시로 재가입 차단.
- 확인: Unit · E2E(모의 공급자) + 출시 전 수동 체크 (A-06)

## ADR-011 AI는 언제나 AI라고 말한다
- 결정: AI 텍스트는 `ai_generated` 플래그 + `<AiContent>` 래퍼로만 렌더링 → 배지 누락이 구조적으로 불가능. AI는 녹음 평가 · 추천 · 리그에 등장하지 않는다. 공급자는 Claude API(Edge Function), 하루 60건 상한.
- 확인: Unit · E2E (S-05)

## ADR-012 중대 신고는 먼저 막고, 나중에 판단한다
- 결정: 불법 촬영물 · 성매매 유도 · 미성년자 대상 성적 접근은 신고 1건에 즉시 숨김 + 제한, 신고자 2명 이상이면 즉시 정지. 관리자가 확인하면 영구 정지가 기본. 증거는 접근 제한 보관소에 1년. 채팅은 텍스트만(이미지 · 영상 유통 경로 자체를 없앰).
- 대안과 버린 이유: 관리자 확인 후에만 조치 → 피해가 커지는 시간 동안 방치됨.
- 확인: Unit · Integration · E2E (S-06, S-07)

## ADR-013 XP = 배운 만큼, RP = 도운 만큼
- 결정: 주간 XP가 리그 점수. RP는 신뢰 배지 · 평가 대기열 우선순위에만. 리그 그룹 30명, 같은 그룹(cohort) 안에서 친구 먼저.

## ADR-014 문서 점검 반영 (2026-12-09)
- 날짜: 2026-12-09
- 상태: 채택
- 문제: 준비 단계 교차 점검에서 문서 간 어긋남 15건과 기획서 이미지-문서 차이가 나왔다.
- 결정:
  1. **grant_reward**: 토큰 · XP · RP 지급 · 차감은 내부 전용 함수 하나만 거친다. `PUBLIC` · `anon` · `authenticated` EXECUTE revoke (RULES R0). 같은 방식으로 `naru_log_event` · `naru_notify` · `naru_recompute_cohorts` · `naru_rebuild_leagues`도 내부 전용.
  2. **ledger**: `target_id text NOT NULL` + UNIQUE `NULLS NOT DISTINCT`. target_id 값 규칙은 RULES R1 표 (`signup`, `streak7:<연속 시작 KST 날짜>:<n>`, recording_id, `<보낸 사람>:<대상>`, 행위 id). 7일 연속 보상은 **7일을 채울 때마다**(7 · 14 · 21일째 …) 지급하고, target_id는 `streak7:<연속 시작 KST 날짜>:<n>`(n = 연속 일수 ÷ 7). 토큰 +10 · XP +30 모두 같은 규칙. 연속이 끊기면 시작 날짜가 바뀌어 새 연속에서 다시 받는다. constants: `STREAK_REWARD_INTERVAL_DAYS = 7`.
  3. **글자 대비**: `successText` · `dangerText` · `leaguePill` 추가. 글자는 4.5:1. 글자 아닌 요소는 `success` · `danger` · `accept` · `flame` · `token` 5개를 3:1로 검사한다. 라이트에서 미달이던 `success` `#2BA471` → `#269264`, `flame` `#F2783A` → `#DE540F`, `token` `#C9A227` → `#9A7C1E`로 명도만 낮췄다(색상 · 채도 유지). 다크 값은 이미 3:1 이상이라 유지. 리그 큰 점수는 800 굵기, 작은 글자는 `leaguePill` 위, 테스트는 그라데이션 양 끝 검사.
  4. **★H-03 인앱 알림**: `notifications` 테이블, kind 7종, 푸시는 범위 밖, 관리자는 `/admin` 배지.
  5. **events**: `naru_log_event`, 5종을 해당 RPC 안에서 기록, P12에서 점검.
  6. **확인 열**: A-08 · S-04에서 `I` 제거. Integration 4개 = R-03 · R-05 · S-09 · S-06이고 Q-03의 확인이다.
  7. **canInteract 활성**: `active` · `restricted` 통과, `suspended` · `banned` 실패. restricted의 행동 제한은 각 RPC가 M1로 거부.
  8. **★A-09 둘러보기**: 읽기 전용, 기기 안 세션, 서버 기록 없음, 데모 데이터만(`demo_browse`), 쓰기는 가입 유도 시트, 그룹 계산 없음.
  9. **닉네임 · 수준**: 2~12자 · 허용 문자 · 금칙어 · `lower(nickname)` unique. level 3종.
  10. **언어**: 모국어는 국적 기본값(변경 가능), 배우는 언어는 반대 언어로 자동(선택 불가).
  11. **cron**: pg_cron이 SQL 함수(`naru_recompute_cohorts`, `naru_rebuild_leagues`)를 직접 호출. Edge Function은 `ai-chat` · `ai-translate` · `delete-account`뿐.
  12. **이름**: 뷰 `league_board_v` · `country_totals_v`, RPC `league_board`는 유지.
  13. **추가 테이블 · RPC**: `mission_completions`, `confirm_slang`, `missions.origin/created_by/cohort_scope`(`user_question`은 같은 그룹에만 노출), `ask_natives`.
  14. **Unit 누적 목표**: P01 ≥75 · P03 ≥80 · P04 ≥84 · P06 ≥88 · P08 ≥90.
  15. **AI 사용량**: 캐시된 번역 재조회는 60건에 세지 않는다.
  16. **이미지 vs 문서**: 문서를 따른다 — 나이는 생년월일 휠(연령대만 표시), 프로필 사진 대신 이니셜 원, 신청 원형 버튼은 기능색 `accept`(`#E8664A`, 흰 아이콘 3.27:1).
  - 결정 과정에서 덧붙인 세부: 기능 수 62개(기획서 51 + 추가 11) · `recommendation_unlocks` 테이블(차감 target_id용) · 미션 XP target_id는 `mission_id`(같은 미션 XP는 1회) · `naru_log_event`에 선택 인자 `user_id`(녹음자 이벤트용) · 내부 함수 revoke 대상에 `PUBLIC` 포함.
- 대안과 버린 이유: `success` 값을 그대로 두고 3:1 기준을 느슨하게 적용 → 라이트 바탕에서 완료 체크가 흐려짐. 푸시 알림 포함 → 범위 · 개인정보 부담이 큼.
- 확인: Unit(Q-01 대비, 보상 키) · Integration(R-03 · R-05) · 체크리스트 보안 항목

## ADR-015 P0 환경 결정
- 날짜: 2026-12-09 · 상태: 채택
- 결정: (1) 웹 출력은 `web.output: "single"`(SPA) — 정적 서버 하나로 E2E, 서버 렌더링 불필요. (2) Supabase CLI는 전역 설치 대신 `supabase` devDependency + `npx supabase`(settings.json 허용 목록과 일치). (3) 라우트는 루트 `app/`, 코드는 `src/` (템플릿의 `src/app`은 쓰지 않음). (4) 주 시작은 월요일 — `kstWeekStart`는 'YYYY-MM-DD' 문자열 반환. (5) ESLint는 `no-restricted-syntax`(hex) · `no-restricted-imports`(GradientHeader)로 구현, 별도 플러그인 없음.
- 대안과 버린 이유: 서버 출력 → 배포 복잡도 증가 / 전역 CLI → 버전 불일치.

## ADR-016 P1 핵심 규칙 구현 결정
- 날짜: 2026-12-09 · 상태: 채택
- 결정:
  1. **RP · XP 감점은 잔액 부족 검사를 하지 않는다.** 잔액 부족(R3 · R4)은 토큰에만 적용. RP −10(신고 삭제 확정)은 RP가 모자라도 전액 반영(RP는 음수가 될 수 있음). SQL `grant_reward`도 같은 표(`tests/cases/reward.json`)를 따른다.
  2. **관리자 `warn`은 상태를 바꾸지 않는다** (`adminDecisionStatus` → `status: null`). 기각만 제한 해제.
  3. **`canEvaluate`는 restricted 평가자를 거부**(M1 `isActionBlockedByStatus`), `canInteract`는 그대로 restricted 통과(C7).
  4. **리그 편성**은 시드(최고 XP 미배정자) 기준 친구 → 비슷한 XP 순으로 채운다. 비표시 · 정지 · 영구 정지 계정은 제외, 서로 차단한 친구는 먼저 넣지 않는다. 시드가 아닌 사람의 친구는 보장하지 않는다(알려진 한계, 베타 데이터로 조정).
  5. **AI 화면은 허용 목록**(`AI_ALLOWED_SURFACES`): 목록 밖 화면은 모두 거부.
  6. **알림 payload 금지 키**는 소문자 · 영숫자만 남겨 비교하고 배열 안까지 검사. 서버는 kind별 허용 키 화이트리스트를 추가로 둔다(P2).
  7. **동의**는 같은 종류의 가장 최근 기록 기준(철회 뒤 재동의 유효).
  8. **연락처 감지**: NFKC 정규화, 국제번호, "카톡 abc123" 감지. 영어 `line: abc`는 요구 사항대로 잡히므로 `next line: hello` 같은 문장은 오탐될 수 있다(미성년 안전 우선, 성인은 경고뿐). 흔한 문장 끝과 겹치는 `.me .co .ly .gg .io`는 URL TLD에서 뺐다. 숫자 사이에 공백을 끼운 우회("0 1 0 …")는 감지하지 못한다 — 서버 · 신고로 보완.
  9. **ESLint hex 금지**는 tests에도 적용하고, 테스트의 색은 `tests/cases/contrast.json`에 둔다(P3에서 tokens.ts로 교체).
  10. 서버가 최종 판정하므로 `cohortOf` · `chatSafetyDecision` · `decideGrant`의 입력(그룹 · 상태 · 잔액)은 서버가 DB에서 채운다. NaN · 비정수 금액, 존재하지 않는 날짜 검증은 RPC에서(P2).
  11. **(보완, 8번 대체) 연락처 감지**: NFKC 정규화 후 공백 · 하이픈 · 점 · 괄호를 걷어 낸 숫자가 9자리 이상 이어지면 전화번호(한글 숫자 공일공… 포함). 날짜(2026.12.09)와 시각(12:30)은 먼저 끊어 오탐을 막는다. 표: `tests/cases/chat-safety.json`.
  12. **(보완) 메신저 ID**: `line` · `라인` 단독은 잡지 않는다. "이름 + id/아이디 + 토큰", "이름 + `:`/`@` 바로 뒤 ID 꼴 토큰(숫자 · `_` · `.` 포함)", "카톡/인스타/ライン + 공백 + ID 꼴 4자 이상"만 잡는다. 그래서 `line: abc`는 더 이상 잡히지 않고 `LINE:abc_12`는 잡힌다.
  13. **(보완, 4번 대체) 리그 편성**: 같은 그룹 안에서 친구 간선(차단 제외)을 union-find로 묶음 → 묶음은 한 리그에 함께, 정원(30) 초과 · 차단 쌍이 낀 묶음은 친구 수가 많은 사람(허브)부터 따라가며 덩어리로 분할 → 큰 묶음부터 리그를 열고 남는 자리는 지난주 XP 평균이 비슷한 묶음(1인 포함)으로 채움. 차단 관계는 같은 리그에 넣지 않는다. 표: `tests/cases/league.json`의 `buildLeagues`.
- 대안과 버린 이유: RP 하한 0 → 신고 삭제 확정 패널티가 가벼운 사용자에게 무효가 됨.
- 확인: Unit (tests/unit, tests/cases)

## ADR-017 P2 DB · RLS · RPC 구현 결정
- 날짜: 2026-12-09 · 상태: 채택
- 결정:
  1. **테스트 먼저**: 거부 케이스(RLS · RPC)를 먼저 쓰고 103개 중 102개 실패(스키마 없음)를 확인한 뒤 구현. 최종 103/103. Integration은 파일 병렬 실행 시 서로의 계정이 섞이므로 `--test-concurrency=1`.
  2. **기본 권한 뒤집기**: 새 테이블 · 함수는 anon/authenticated/PUBLIC에 아무 권한도 없다(0001). PostgreSQL 기본 PUBLIC EXECUTE는 스키마 한정 revoke로 안 지워져 전역(`for role postgres`)으로도 끄고, 0008에서 한 번 더 잠근다. 앱 역할은 테이블 SELECT(정책 있는 것만, 일부는 열 단위)와 명시한 RPC EXECUTE만 가진다. INSERT/UPDATE/DELETE 권한은 어떤 테이블에도 없다.
  3. **`naru_assert_active(mode)`**: `'active'`(기본) · `'new'`(프로필 만들기 전: `complete_profile`) · `'any'`(정지 · 영구 정지도 허용: 이의 제기 · 내 데이터 · 알림 · 내 녹음 삭제). 모든 쓰기 RPC 첫 문장. 정지 종료 시각이 지났으면 자동 해제.
  4. **`naru_can_interact(a, b)`**는 앱 역할이 자기 자신이 낀 쌍만 물을 수 있다(남의 그룹을 캐내는 통로 차단). `naru_cohort`는 내부 전용. 본인 그룹은 `naru_my_cohort()`.
  5. **가입 동의는 `complete_profile`의 `p_consents`로 한 트랜잭션에** 기록한다(프로필이 생기기 전에는 `consents`에 FK가 걸려 `record_consent`를 쓸 수 없음). `record_consent`는 가입 후(음성 동의 등) 용도.
  6. **`profiles`는 열 단위 SELECT**(status · is_demo · 설정 열 제외), 본인 전체 행은 `my_profile()` RPC. `mission_answers`는 `author_id` 열을 뺀다(C5: 작성자 프로필은 눌리지 않음).
  7. **오류 코드** `naru:<코드>`로 통일(`src/lib/supabase.ts`의 `naruErrorCode`). 순서: assert_active → restricted → cannot_interact → 도메인 검사.
  8. **`submit_report`는 `naru_can_interact`를 쓰지 않는다**(미성년이 성인을 신고할 수 있어야 함). 중대 신고 처리는 내부 `naru_apply_report_actions(target, now)` — 같은 신고자 중복은 1명, 숨김 · 자동 차단 · `evidence_holds`(FK 없음: 신고 · 사용자가 지워져도 사본 유지, 1년 보관).
  9. **Storage**: Supabase가 `storage.objects` 직접 삭제를 막아 `delete_recording`은 DB 행(평가 cascade)을 지우고 경로를 돌려준다 → 클라이언트가 Storage API로 파일 삭제(`recordings_delete_own`). 탈퇴 시 잔여 파일은 `delete-account` Edge Function(P11). 재생은 `naru_can_play_recording`(RPC와 Storage 정책이 같은 판정).
  10. **`submit_mission_answer(p_source)`**: `native`(모국어 미션에 원어민 답변, 토큰 3 · XP 10) / `learner`(배우는 언어 미션 직접 쓰기 = 미션 완료, XP 10, 이벤트 `mission_completed`). 학습자 글은 공개 답변으로 저장하지 않는다.
  11. **`react_answer`**: 보상은 항상 지급하되, 보낸 사람 닉네임이 담긴 알림은 `naru_can_interact`가 참일 때만 보낸다(C5: 그룹이 다른 답변 콘텐츠로 서로를 알게 되지 않도록).
  12. **리그 재편성(SQL)**은 같은 그룹 · 지난주 XP 순으로 30명씩 자른다(데모 · 정지 계정 제외). 친구 먼저 넣기(union-find)는 TS `buildLeagues`에만 있고 SQL 이식은 P10(G-03)에서 한다. 그 전까지 실제 월요일 배치는 친구 묶음을 보장하지 않는다(알려진 한계).
  13. **임시 안전 검사**: `send_message`는 미성년에게 링크 · `@` · 긴 숫자열만 막는다. 전체 연락처 감지(chat-safety 케이스표를 SQL로)는 P9(X-09)에서 완성. 케이스표 중 `chat-safety` · `contrast`는 TS 전용이라 SQL 케이스 테스트에서 뺐다(interact · reward · limits · league · moderation은 SQL로도 실행).
  14. **미구현(후속 단계)**: `delete_my_account`(Edge Function 경유, P4 S-04) · 설정 변경 RPC(P4) · 7일 연속 보상 지급 RPC(P5/P6 H-02) · 신고자 남용 제한 M4(P11) · AI 호출 상한 테이블 갱신(P9). 필요한 열 · 상수는 이미 있다.
  15. **시드**: 데모 24명(성인 한 8 · 일 8, 미성년 한 4 · 일 4, 비밀번호 없음) + 로컬 관리자 `naru_staff`(is_demo=false). 오늘의 한 문장은 10문장을 순환해 30일, 미션 30(카테고리 10 × 3, 성인 지향 3), 신조어 12, AI 캐릭터 4(미성년 변형 2), 약관 초안 v1(ko · ja). 음성 파일 없음.
  16. **리뷰 반영(고침)**: 증거 걸린 녹음은 본인 삭제 불가(`naru:evidence_hold`) · 동의 철회는 정지 계정도 가능 · 동의 버전은 `legal_documents`에 있는 것만 · 답변 감사 보상은 보낸 사람·작성자별 1회(그룹이 다르면 target_id를 해시해 UUID 비노출) · 성인 지향 미션 답변에 미성년 반응 불가 · overall 순위에서 데모 제외 · `admin_decide`는 열린 신고만, 기각해도 관리자 정지·다른 중대 신고는 유지 · 평가·답변 신고 조치 시 RP −10(`report_confirmed`) · 친구 신청은 프로필 행 잠금 후 횟수 계산(동시 요청 경합 제거).
  17. **리뷰 반영(후속 단계로 미룸 · 알려진 한계)**: (a) 중대 신고 음성 사본을 `evidence` 버킷에 실제로 복사하는 일은 Edge Function 필요 → P11, 그 전까지 삭제 차단으로 보존 (b) Storage 업로드 정책이 음성 동의 · 계정 상태를 보지 않음(고아 파일만 생기고 행은 RPC가 거부) → P11 (c) 재가입 차단은 이메일 해시 하나뿐 · 이메일 없는 계정 · 소금(HMAC) · OAuth subject 추가 → P4/P11 (d) ~~국적 선택으로 성인 기준을 고를 수 있음~~ → ADR-018로 해결(성인 기준 만 19세 통일). 가입 후 국적 변경 차단은 P4 설정 RPC에서 (e) 평가 코멘트 · 신조어 신고 시 콘텐츠 숨김 열 없음 → P11 (f) 일부 숫자(RP 2 · 1, 글자 수 한도, 정지 7 · 30일, 데모 값)가 SQL에 직접 적힘 → `naru_const_*`로 옮기는 정리는 P12 (g) 오늘의 한 문장 녹음 XP 하루 1회 제한 여부는 P6에서 결정 (h) `evidence_holds` 1년 파기 cron · 7일 연속 보상 · 평가 XP 20건 초과 시 토큰까지 막히는 점(RULES는 XP만 제한)은 P5/P6/P12에서 정리.
- 대안과 버린 이유: 테이블 직접 쓰기 + RLS 정책 → 규칙이 정책 · 클라이언트에 흩어짐 / 열 단위 대신 뷰 → 뷰는 RLS를 우회해 그룹 분리를 따로 구현해야 함.
- 확인: Integration 103(`tests/integration`) · `supabase db reset` · 쿼리 증거(RLS off 0, 내부 함수 EXECUTE 없음, anon 실행 가능 함수 = `demo_browse` 하나)

## ADR-018 성인 기준은 국적과 관계없이 만 19세
- 날짜: 2026-12-09 · 상태: 채택
- 문제: 국적을 본인이 입력하므로, 국적별 성인 기준을 쓰면 우회가 가능하다. 예: 한국 만 18세가 국적을 일본으로 고르면 성인 그룹에 들어간다.
- 결정: 성인 기준을 국적과 관계없이 만 19세 하나로 통일한다(`ADULT_AGE`). 그룹은 서버가 생년월일로만 계산하고 국적은 입력이 아니다. 일본 국적 만 18세도 미성년 그룹.
- 대안과 버린 이유: 국적별 기준 유지 → 국적 선택으로 우회 가능 / 신분 확인으로 국적 검증 → 베타 범위 밖.
- 확인: Unit · Integration (`tests/cases/cohort.json`을 TS · SQL이 함께 읽음)

---
## ADR-019 P3 디자인 시스템 구현 결정
- 날짜: 2026-12-09 · 상태: 채택
- 결정: (1) `lineStrong` 토큰 추가 — 다크에서 `line`이 paper와 거의 구분되지 않아 버튼 · 칩 · 세그먼트 · 스켈레톤이 평평해 보임(design-reviewer). 카드는 `line` 유지. (2) `surfaceSunken`은 line을 **surface** 위에 50%(paper 위는 successText 4.5:1 미달). (3) 다크 `inkMuted #A8A49C` 확정. (4) AI 텍스트는 불투명 객체 `AiText`(`asAi`)로만 다루고 `<AiContent>`만 그린다 — `<Text>` children에 넣으면 타입 오류(테스트로 고정). (5) 글꼴은 Pretendard · Pretendard JP TTF 4굵기씩 번들, 한국어 앱의 일본어 문장용으로 둘 다 로드(현재 언어 먼저). 용량이 커서(약 32MB) 서브셋은 P12. (6) 언어 변경 시 Provider 트리를 내리지 않는다(내비게이션 상태 초기화 방지). (7) 데모 배지는 `token` 대신 `inkMuted`(토큰 동전 색과 의미 겹침 방지). (8) 저장은 웹 localStorage · 앱 SecureStore(`src/lib/storage.ts`). (9) 리액트 컴파일러 린트 때문에 shared value는 `.set()`으로 쓴다. (10) 린트: UI 문자열(한글 · 가나 · 한자) JSX 하드코딩 금지, `app/dev`는 GradientHeader 예외, 토큰 검증 테스트는 hex 예외. (11) E2E 워커 1개(폰트 로딩 경합으로 병렬 시 간헐 실패).
- 확인: Unit(tokens-contrast · ui-i18n · ai-render-types) · E2E(ui-catalog)

## ADR-020 P04 로그인 · 동의 · 가입 구현 결정
- 날짜: 2026-12-10 · 상태: 채택
- 결정: (1) 클라이언트는 `AppApi` 인터페이스 + `supabaseApi` + `mockApi`. 최종 결과물이 모의 서버 웹 데모이므로(6시간 모드) `EXPO_PUBLIC_NARU_MOCK=1` 빌드에만 mock이 들어가고, 일반 export에는 없다(`dist`에서 `naru.mock.db` 0건 확인). (2) 네이티브 Apple/Google 로그인은 EXT-02·03 키가 생길 때까지 `provider_unavailable`, 웹은 `signInWithOAuth`. (3) 재가입 차단: 이메일 + 소셜 sub의 HMAC-SHA256 해시(소금은 `naru_server_secrets`), 해시가 없으면 가입 거부(`identity_unavailable`). (4) 설정 변경은 허용 목록 RPC `update_my_settings`(국가·생년월일·성별·닉네임·코호트·학습 언어는 `immutable_field`). (5) 닉네임 중복 확인 RPC `is_nickname_taken`(대소문자 무시). (6) 동의는 가입 완료(`complete_profile`) 때 한 번에 기록. (7) 둘러보기는 메모리만, 쓰기 동작은 `DemoGate`가 막고 가입 시트를 띄움. (8) `app/index.tsx` 삭제 — 시작 경로는 `Gate`가 결정. (9) e2e는 별도 mock 빌드 `dist-e2e`(포트 8091), 워커 2개, 정적 서버 압축 끔.
- 확인: Unit p04-onboarding · Integration p04-settings-identity · E2E p04-auth

## ADR-021 모의 "세상" 저장소 (6시간 모드 데모)
- 날짜: 2026-12-10 · 상태: 채택
- 결정: (1) 화면 데이터는 `src/features/world`(seed · store)에서 읽고 쓴다. 토큰 · XP · 연속 학습 · 알림 · (이후) 녹음 · 평가 · 친구 · 채팅 · 리그가 여기에 있고 `localStorage`(`naru.mock.world`)에 남는다. 규칙(연속 일수 · 보상 키 · 알림 payload 검사)은 `src/core`를 그대로 쓴다. (2) 서버 RPC · RLS · Integration 테스트는 그대로 두며, 화면의 실서버(supabaseApi) 연결은 데모 이후로 미룬다(이월). (3) 데모 계정 4개(한국 성인 · 일본 성인 · 한국 미성년 · 관리자)는 mockApi가 항상 만든다. 설정 맨 아래 "데모 도구"에서 전환 · 초기화. (4) 미성년 ↔ 성인은 시드 사람 목록에서도 섞이지 않는다(`peopleFor`). (5) 리액트 컴파일러가 외부 저장소 읽기를 재사용하지 않도록 읽기 함수에 `rev`(세상 변경 번호)를 넘긴다. (6) 홈은 제목 대신 날짜 줄이 heading(접근성).
- 확인: E2E p05-home

## ADR-022 P09 교류 · AI 캐릭터 구현 결정
- 날짜: 2026-12-10 · 상태: 채택
- 결정: (1) 추천 · 신청 · 친구 · 채팅 · AI 기록 · 질문은 모의 세상(`world.social`, `src/features/world/social.ts`)에 두고, 판정은 `src/core`(matching · limits · exchange · chatSafety)를 그대로 쓴다. (2) 하루 추천 목록은 날짜별로 한 번 정렬해 저장하고(10명 + 토큰 묶음 × 5), 11번째부터 `LockedCard`. 추천 이유는 공통 관심사 · 상대가 잘 아는 것 · 내가 알려줄 수 있는 것뿐이며 입력 타입에 나이 · 성별 · 외모가 없다. (3) 데모 사람은 그룹 · 언어 짝마다 16명(`EXCHANGE_PEOPLE`) — 하루 10 + 5명을 채우기 위함. 데모 상대는 신청 4초 뒤 수락, 메시지 2.2초 뒤 답장, 질문 6초 뒤 같은 그룹 원어민 2명이 답한다(전부 `데모` 배지). (3-1) 처음 교류 화면을 열면 데모 계정마다 "이미 친구 1명 + 받은 신청 1건"이 시드된다(받은 신청은 알림 없이). (4) 연락처 감지는 SQL `naru_contact_kinds`/`naru_chat_safety`로 구현해 TS `detectContact`와 같은 케이스표(`chat-safety.json`, SQL 41건)로 검증하고 `send_message`의 임시 정규식을 교체. 성인 경고는 UX(보내기 전 시트)이고 서버는 성인을 막지 않는다. 읽기 전용 채팅(그룹 변경 · 차단 · 정지)은 이유를 화면에 밝히지 않는다. (5) AI: Edge Function `ai-chat` · `ai-translate`(Claude `claude-haiku-5-5`, 키는 비밀값)를 작성했고, 키가 없으면(EXT-04) 503 `ai_unavailable`. 앱은 `AiProvider`(`scriptedProvider`, 캐릭터별 대본 · 교정 사전 · 거절 규칙)로 같은 응답 모양 `{reply, translation, correction?}`을 받는다. 번역 사전에 없는 문장은 "(데모 번역)" 접두. (6) AI 사용량 60건은 서버 함수 `naru_ai_reserve(user, cached)`가 센다(service_role 전용, 캐시된 번역은 항상 허용 · 세지 않음). 캐릭터 대화 1턴 = 1건(번역 · 교정은 같은 응답에 들어 있어 추가로 세지 않음), 해석 보기는 새로 만들 때만 1건. (7) 모든 AI 말풍선 · 번역 · 교정은 `<AiContent>`로 그려 배지가 붙는다(교정 카드는 본문과 설명에 각각 배지). (8) `ask_natives`: 같은 그룹에만 보이는 질문(`cohort_scope`)을 `/question/[id]`로 보여 주고, 해당 언어 원어민만 답할 수 있다(+3 토큰 · +10 XP, 대상 = 질문 id). (9) 차단은 모의 세상에서 추천 · 친구 목록 · 채팅 입력에서 상대를 뺀다(차단 목록 화면 · 신고는 P11). (10) `ProfileCard`를 기획서대로 확장(사람+ 아이콘, 국기 · 오늘 n/10 · 이유 슬롯 · 비용 문구). (11) 매칭 모달은 `WorldWatcher`가 어느 화면에서든 띄운다.
- 리뷰 후 추가: (12) 질문 · 답변도 미성년 연락처 차단(0014, `ask_natives` · `submit_mission_answer`), 성인 경고는 화면. (13) 원어민에게 물어보기에는 내가 쓴 문장만 올리고 AI 교정문은 올리지 않는다(AI 표시 없이 게시되는 것을 막음). (14) 차단은 친구 목록 · 매칭 · 질문 · 답변에서 양방향. (15) 다른 그룹 사람의 채팅 주소는 "없는 사람"으로 보인다.
- 확인: Unit p09-exchange(14) · Integration p09-ai-usage(4) + sql-cases chat-safety(41) · E2E p09-exchange(5)

## ADR-023 P10 리그 · P11 안전 구현 결정
- 날짜: 2026-12-10 · 상태: 채택
- 결정: (1) 리그 화면은 모의 세상에서 `core/league`(buildBoard · countryTotals · leagueDaysLeft)를 그대로 써 계산한다. 같은 그룹의 데모 사람 29명 + 나, 친구 먼저. 이번 주 XP는 원장(ledger)의 이번 주 XP 합. (2) 국가 합계 카드는 모의 서버에서 사람이 모두 데모라 0이 되므로 데모를 포함해 보여 주고 "데모 데이터" 배지를 단다 — 실서버는 RULES G2대로 데모 · 비표시를 뺀다(Unit으로 확인). (3) SQL `naru_rebuild_leagues`는 `naru_plan_leagues`로 TS `buildLeagues`와 같은 편성(친구 묶음 · 허브 분할 · 차단 분리)을 낸다(0015, 케이스표를 SQL로도 실행). (4) 신고는 `world/safety`가 core/moderation 함수로 판정: 신고 즉시 신고자↔대상 자동 차단 · 신고한 내용은 신고자에게 가려지고 중대 신고는 모두에게 가려짐 · 중대 1명 restricted, 서로 다른 2명 suspended. 관리자 결정 '기각'을 허위 신고로 센다(3회 → 30일 신고 제한, 서버 0016과 동일). (5) 모의 계정 상태는 `AccountBridge`로 mockApi에 연결 — 프로덕션 번들에는 mockApi가 없어 비어 있다. 영구 정지 이메일은 `bannedEmails`에 남아 계정 삭제 뒤에도 재가입이 막힌다. (6) restricted 계정은 `useDemoGuard`에서 메시지 · 친구 신청 · 녹음 · 평가를 막고 모든 Screen 위에 배너를 단다(서버 RPC도 따로 거부). (7) 공적 신고 창구는 기관 이름만 표시, 링크는 EXT-07 확정 뒤(TODO). (8) 개인정보처리방침에 "채팅 텍스트가 AI 번역에 쓰임" 추가(버전은 초안 v1 유지, 법률 검토 때 올림).
- 확인: Unit league-matching(+4) · Integration p10-league-rebuild(8) · p11-safety-carryover(5) · E2E p10-league(2) · p11-safety(3)

## ADR-024 디자인 이월 정리 — 데모 표시 · 토스트 · 워드마크
- 날짜: 2026-12-10 · 상태: 채택
- 결정: (1) 데모 표시는 **한 화면의 참가자가 전부 데모면 화면에 한 줄**, 실제 사용자와 데모가 섞이면 **행마다 배지**. 리그는 전원 데모라 헤더 아래 "모든 참가자는 데모예요" 한 줄(행 배지 제거). 추천 · 평가자 · 미션 답변 · 채팅처럼 섞일 수 있는 화면은 지금처럼 행 배지 유지(사용자 안전: 실제 사람과 데모를 구분). 실서버에서 실제 사용자가 섞이면 한 줄 표시는 `rows.some(demo)`일 때만 나오므로 행 배지를 되살려야 한다. (2) 토스트는 모든 화면에서 하단 CTA 바(또는 탭 바) 바로 위 12px에 뜨고 2.4초 뒤 사라진다. `Screen` · `ChatShell`이 하단 고정 영역 높이를 `useToastInset`으로 알리고, 가장 나중에 열린 화면이 이긴다. (3) 타이포 7단계는 본문 스타일 전용, 로그인 · 스플래시 워드마크는 별도 브랜드 토큰 `brandStyles.wordmark`(52px)로 7단계 밖에 둔다(Unit은 본문 7단계 + 워드마크 48~56 범위를 따로 확인). (4) `ListRow`는 `onPress`가 있으면 기본으로 오른쪽 › 를 붙인다.

## 템플릿
```
## ADR-0NN 제목
- 날짜:
- 상태: 제안 | 채택 | 대체됨(ADR-0MM)
- 문제:
- 결정:
- 대안과 버린 이유:
- 확인:
```
