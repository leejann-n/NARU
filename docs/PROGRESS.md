# NARU — 진행 상황

> Claude Code가 작업을 끝낼 때마다 갱신한다. 세션이 끊겨도 여기서 이어간다.

## 준비
- [x] 문서 읽기 · 요약 · 문서 간 모순 점검
- [x] 기획서 화면 PNG 9장 저장(docs/screens) + 직접 열어 확인
- [x] 문서 점검 15건 + 이미지-문서 차이 반영 (ADR-014)

## 단계

| 단계 | 내용 | 프롬프트 | 상태 |
|---|---|---|---|
| P0 | 환경 세팅 · 완료 명령 5개 골격 | prompts/P00 | ☑ |
| P1 | 핵심 규칙 (`src/core`) + Unit | prompts/P01 | ☑ |
| P2 | DB · RLS · RPC + Integration | prompts/P02 | ☑ |
| P3 | 디자인 시스템 · 내비게이션 · i18n · 테마 | prompts/P03 | ☑ |
| P4 | 로그인 · 동의 · 가입 · 설정 · 둘러보기 (A-01~09) | prompts/P04 | ☐ |
| P5 | 홈 · 알림 (H-01~03) | prompts/P05 | ☐ |
| P6 | 오늘의 한 문장 (D-01~05) | prompts/P06 | ☐ |
| P7 | 학습 (L-01~10) | prompts/P07 | ☐ |
| P8 | 보상 · 마이 (R-01~05) | prompts/P08 | ☐ |
| P9 | 교류 · AI 캐릭터 (X-01~09) | prompts/P09 | ☐ |
| P10 | 리그 (G-01~08) | prompts/P10 | ☐ |
| P11 | 안전 · 신고 · 제재 · 관리자 (S-01~09) | prompts/P11 | ☐ |
| P12 | 품질 · 디자인 검수 · E2E 20 · 배포 | prompts/P12 | ☐ |

## 테스트 개수
- Unit: 260 / 90 (실측 · P03 목표 ≥80 충족) (누적 목표: P01 ≥75 · P03 ≥80 · P04 ≥84 · P06 ≥88 · P08 ≥90)
- Integration: 121 / 4 (실측 · 핵심 4개 R-03 · R-05 · S-06 · S-09 + 거부 매트릭스 · SQL 케이스표 · 불변식)
- E2E: 9 / 20 (실측 · smoke 1 + ui-catalog 8)

## 기능 (62 = 기획서 51 + 추가 11)
H-01 ☐ H-02 ☐ ★H-03 ☐
A-01 ☐ A-02 ☐ A-03 ☐ A-04 ☐ A-05 ☐ ★A-06 ☐ ★A-07 ☐ ★A-08 ☐ ★A-09 ☐
L-01 ☐ L-02 ☐ L-03 ☐ L-04 ☐ L-05 ☐ L-06 ☐ L-07 ☐ L-08 ☐ L-09 ☐ L-10 ☐
D-01 ☐ D-02 ☐ D-03 ☐ D-04 ☐ D-05 ☐
R-01 ☐ R-02 ☐ R-03 ☐ R-04 ☐ R-05 ☐
X-01 ☐ X-02 ☐ X-03 ☐ X-04 ☐ X-05 ☐ X-06 ☐ X-07 ☐ X-08 ☐ ★X-09 ☐
G-01 ☐ G-02 ☐ G-03 ☐ G-04 ☐ G-05 ☐ G-06 ☐ G-07 ☐ G-08 ☐
S-01 ☐ S-02 ☐ S-03 ☐ S-04 ☐ S-05 ☐ ★S-06 ☐ ★S-07 ☐ ★S-08 ☐ ★S-09 ☐
Q-01 ☐ Q-02 ☐ Q-03 ☐ ★Q-04 ☐

## 이월 항목 (P02 → 각 단계, 자세한 내용은 prompts/P##의 "이월 항목")
- P04: 설정 변경 RPC 신규 / 재가입 차단 확장
- P05: 7일 연속 보상 지급
- P06: 녹음 삭제를 Edge Function `delete-recording`으로 이동 / `recordings` 버킷 업로드 정책에 "활성 계정 AND 유효한 음성 동의" 판정 추가 / 오늘의 한 문장 녹음 XP를 하루 1회로 제한할지
- P09: 미성년 연락처 차단 정식화
- P10: SQL `naru_rebuild_leagues`에 친구 묶음 반영
- P11: 중대 신고 증거 음성을 `evidence` 버킷으로 실제 복사 / `delete_my_account` / 신고자 남용 제한 M4 / 평가 코멘트 · 신조어 신고 시 콘텐츠 숨김

## 작업 로그
<!-- 형식: YYYY-MM-DD · 단계 · 한 일 · 남은 일 · 막힌 것 -->
2026-12-09 · 준비 · 문서 읽기 · 화면 PNG 9장 · 문서 점검 15건 반영(ADR-014, 기능 62개로 변경) · 남은 일: Docker(WSL2) · Supabase CLI 설치, git user 설정 · 막힌 것: 없음
2026-12-09 · P0 · Expo(SDK 58, expo-router, web output=single) · TS strict + `@/` 별칭 · 의존성 · 폴더 골격 · 스크립트 5종 · ESLint 커스텀 규칙(hex 금지, GradientHeader 제한) · `src/lib/time.ts` + Unit 4 · Playwright 스모크 1 · supabase init(npx, devDependency) · git init · 남은 일: Docker(WSL2) 설치 후 `supabase start`(P2 전), 서버 Integration 테스트 파일 없음(P2) · 막힌 것: 없음
2026-12-09 · P1 · src/core 모듈 20개 + constants/types · tests/cases 6개(interact · reward · limits · league · moderation · contrast) · Unit 135 통과 · rules/safety 리뷰 반영(ADR-016) · 남은 일: 서버 SQL이 같은 케이스표를 읽게(P2), NaN·존재하지 않는 날짜 검증은 RPC에서 · 막힌 것: 없음
2026-12-09 · P1 보완 · 연락처 감지(숫자 9자리 이상 · 한글 숫자 · line 오탐 축소) · 리그 편성(친구 묶음 union-find · 분할 · 차단 분리) · tests/cases chat-safety.json 추가, league.json 갱신 · Unit 179 · 남은 일: 없음 · 막힌 것: 없음
2026-12-09 · 재부팅 전 저장 · 진행 중 작업 없음, 작업 트리 깨끗(P0 · P1 · P1 보완 커밋 완료) · 남은 일: P2(DB · RLS · RPC + Integration) 시작 — 먼저 Docker(WSL2) · Supabase CLI 설치 확인 후 `supabase start`, 서버 SQL이 tests/cases/*.json을 읽게 하기, NaN · 존재하지 않는 날짜 검증은 RPC에서 · 막힌 것: 없음
2026-12-09 · P2 · 테스트 먼저(103개 중 102 실패 확인) → 마이그레이션 0001~0008 · seed.sql · RLS 전 테이블 36개 · RPC 30개 + 내부 함수 · Storage · pg_cron 4개 · src/lib/supabase.ts + database.types.ts · Integration 111(리뷰 반영 9개 포함) · 완료 명령 5개 통과(Unit 180) · rules/safety 리뷰 반영 · ADR-017 · 남은 일: 문서의 `delete_my_account` · 설정 변경 RPC(P4), 7일 연속 보상(P5/P6), 리그 친구 묶음 SQL(P10), 전체 연락처 감지 SQL(P9), 신고자 남용 M4(P11) · 막힌 것: 없음
2026-12-09 · P2 후속 · 성인 기준 국적 무관 만 19세로 통일(ADR-018, cohort.json 케이스표 TS · SQL 공유) · 알려진 한계를 P04 · P05 · P06 · P09 · P10 · P11 prompts의 "이월 항목"으로 이월 · 남은 일: 없음 · 막힌 것: 없음
2026-12-09 · P3 · tokens.ts · Pretendard/JP 번들 · Q-01 대비 테스트 · 컴포넌트 26개 · AiText 브랜드 타입 · 탭 4개 + 라우트 그룹 · i18n ko/ja · 테마/언어 저장 · /dev/ui 카탈로그 · design-reviewer 반영(ADR-019) · 남은 일: Sheet 열림/Toast/녹음 중 상태 스크린샷, 글꼴 서브셋(P12), /dev/ui 프로덕션 숨김(P12) · 막힌 것: 없음
2026-12-09 · P3 정리 · 글꼴 서브셋(ko: KS X 1001 한글 2,350자 / ja: 가나 + JIS X 0208 + 한글 2,350자 · 4굵기 ttf + woff2, 원본 미커밋, 합계 약 19MB) · design-reviewer 재검수 8.7/10(1차 7.5) · 리그 뒤로가기/단축 버튼 · Sheet/Toast/녹음 중 샘플 · lint 경고 0 · 다크 ai 색 · 남은 일: 비활성 버튼 가독성 · 토스트 위치 확인(P4 이후 화면에서) · 막힌 것: 없음
