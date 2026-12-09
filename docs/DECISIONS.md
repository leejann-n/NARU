# NARU — 핵심 설계 결정 (ADR)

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
- 결정: 서버가 계산한 그룹(KR 만 19세, JP 만 18세 기준)이 다르면 추천 · 신청 · 채팅 · 음성 평가 · 리그 목록 · 프로필 열람 모두 불가. 판정은 `canInteract` / `naru_can_interact` 하나. 1:1이 아닌 콘텐츠(미션 답변 · 신조어 · 국가 합계)만 그룹을 넘는다. 미성년 채팅은 링크 · 연락처 차단.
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

---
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
