# P1 — 핵심 규칙 (src/core) + Unit 테스트

docs/RULES.md(전체), docs/DECISIONS.md를 읽어. **UI · DB 없이 순수 TypeScript 규칙만** 만든다.

## 할 일
1. `src/core/constants.ts` — RULES.md의 모든 숫자 · 열거값 (토큰 · XP · RP 표, 연령 기준, 신고 사유와 등급, AI 라벨 종류, 닉네임 규칙 · 금칙어 · 수준 3종, 알림 kind 7종, 이벤트 5종 등).
2. 모듈 (입력 → 출력, 시간은 인자로):
   - `cohort.ts` — `cohortOf(birthDate, country, now)`, 만 14세 미만 판정, 성인 전환 감지
   - `interact.ts` — **`canInteract(a, b, ctx)`** = 같은 그룹 AND 서로 차단 아님 AND 둘 다 활성(**active · restricted 통과, suspended · banned 실패**, C7). restricted의 행동 제한은 별도 함수가 판정. 다른 모듈은 반드시 이걸 호출
   - `consent.ts` — 가입 가능 여부(필수 4종), 녹음 가능 여부(음성 동의), 재동의 필요 여부(버전 비교)
   - `auth.ts` — 이메일 · 비밀번호 형식 검증
   - `reward.ts` — 보상 키(**R1 표의 target_id 규칙**: `signup` · `streak7:<연속 시작 날짜>:<n>`(n = 연속 일수 ÷ 7) · recording_id · `<보낸 사람>:<대상>` · 행위 id, 빈 값 불가), 7일마다 연속 보상 판정(`STREAK_REWARD_INTERVAL_DAYS`), 중복(R1), 일일 상한 부분 지급(R2), 잔액(R4), 차감 가능(R3), 정지 계정 거부(R6), 평가 XP 일 20건
   - `limits.ts` — 추천 가림(X3), 신청 비용(X4), AI 일 60건
   - `evaluation.ts` — 자격(V2: 모국어 · 본인 아님 · canInteract), 점수 검증, 평균, 녹음당 3명, 공개 범위 필수(V1), 재생 권한(V4)
   - `streak.ts` — 오늘 할 일 진행도, 1개 이상 인정, 완벽한 하루, 연속 일수
   - `league.ts` — 주 경계, 동점 순위, 30명 리그 편성(같은 그룹, 친구 먼저, 비슷한 XP), 국가 합계(데모 · 비표시 제외)
   - `matching.ts` — 후보 필터(X1), 정렬 · 이유(X2) — **입력 타입에 나이 · 성별 · 외모 필드 자체가 없게**
   - `chatSafety.ts` — 연락처 · 링크 감지(전화번호, 이메일, URL, 카톡/LINE/인스타 ID 패턴), 그룹별 처리(경고/차단)
   - `moderation.ts` — 신고 등급, 자동 조치 결정(M1~M4), 계정 상태 전이(active → restricted → suspended → banned)
   - `ai.ts` — AI 라벨 결정(`ai_generated` + 출처 → 배지 종류)
   - `answers.ts` — 연령대 묶기, 출처 배지, 미성년용 미션 필터(L3)
   - `contrast.ts` — WCAG 대비(글자 4.5:1, 글자 아닌 요소 3:1, 리그 그라데이션 양 끝 색 검사)
   - `profile.ts` — 닉네임 검증(2~12자 · 허용 문자 · 금칙어 · 소문자 정규화 비교), 수준 3종, 모국어 기본값(국적) · 배우는 언어 = 모국어의 반대(C9)
   - `notify.ts` — 알림 kind 7종, 안 읽은 수 · 점 표시 판정, payload에 비공개 필드 금지(N4)
   - `demo.ts` — 둘러보기(A-09) 세션: 쓰기 동작 판정 → 가입 유도(C8)
3. `tests/cases/*.json` — interact · reward · limits · league · moderation 케이스표 (P2에서 SQL도 같은 표 사용).
4. Unit 테스트 **누적 75개 이상**(이후 누적 목표: P03 ≥80 · P04 ≥84 · P06 ≥88 · P08 ≥90). 이름에 기능 ID. 경계값 필수:
   - 만 14세 생일 전날/당일, 만 19세 경계(국적 무관, ADR-018), 미성년 ↔ 성인 canInteract false
   - 10번째/11번째 카드, 3번째/4번째 신청, 상한 48에서 +5 → +2만, 잔액 4에서 −5
   - 일 23:59:59 vs 월 00:00 KST, 동점 3명, 데모만 있는 국가
   - 중대 신고 1명 → restricted, 2명 → suspended, 같은 신고자 2번은 1명으로
   - "010-1234-5678", "line: abc", "https://…" 감지 / 일반 문장 오탐 없음
   - 7일 연속 보상: **7일째 지급(n=1), 13일째 없음, 14일째 지급(n=2)**, 연속이 끊기고 새 연속의 7일째 지급(시작 날짜가 달라 새 키), 같은 연속의 같은 n 재지급 거부, 토큰 +10 · XP +30 모두 같은 키 규칙
   - restricted 계정은 canInteract 통과 · suspended/banned는 실패, 닉네임 1자/2자/12자/13자 · `Naru`와 `naru` 중복, 보상 키 `target_id` 빈 값 거부, 대비: 그라데이션 양 끝

## 순서
모듈마다: 테스트 먼저 → 실패 확인 → 구현 → 통과.

## 완료 기준
typecheck · lint · test 통과, 테스트 개수 보고, PROGRESS.md 갱신(규칙 완료 메모).
