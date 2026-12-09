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
| P2 | DB · RLS · RPC + Integration | prompts/P02 | ☐ |
| P3 | 디자인 시스템 · 내비게이션 · i18n · 테마 | prompts/P03 | ☐ |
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
- Unit: 179 / 90 (P01 목표 ≥75 충족) (누적 목표: P01 ≥75 · P03 ≥80 · P04 ≥84 · P06 ≥88 · P08 ≥90)
- Integration: 0 / 4
- E2E: 1 / 20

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

## 작업 로그
<!-- 형식: YYYY-MM-DD · 단계 · 한 일 · 남은 일 · 막힌 것 -->
2026-12-09 · 준비 · 문서 읽기 · 화면 PNG 9장 · 문서 점검 15건 반영(ADR-014, 기능 62개로 변경) · 남은 일: Docker(WSL2) · Supabase CLI 설치, git user 설정 · 막힌 것: 없음
2026-12-09 · P0 · Expo(SDK 58, expo-router, web output=single) · TS strict + `@/` 별칭 · 의존성 · 폴더 골격 · 스크립트 5종 · ESLint 커스텀 규칙(hex 금지, GradientHeader 제한) · `src/lib/time.ts` + Unit 4 · Playwright 스모크 1 · supabase init(npx, devDependency) · git init · 남은 일: Docker(WSL2) 설치 후 `supabase start`(P2 전), 서버 Integration 테스트 파일 없음(P2) · 막힌 것: 없음
2026-12-09 · P1 · src/core 모듈 20개 + constants/types · tests/cases 6개(interact · reward · limits · league · moderation · contrast) · Unit 135 통과 · rules/safety 리뷰 반영(ADR-016) · 남은 일: 서버 SQL이 같은 케이스표를 읽게(P2), NaN·존재하지 않는 날짜 검증은 RPC에서 · 막힌 것: 없음
2026-12-09 · P1 보완 · 연락처 감지(숫자 9자리 이상 · 한글 숫자 · line 오탐 축소) · 리그 편성(친구 묶음 union-find · 분할 · 차단 분리) · tests/cases chat-safety.json 추가, league.json 갱신 · Unit 179 · 남은 일: 없음 · 막힌 것: 없음
2026-12-09 · 재부팅 전 저장 · 진행 중 작업 없음, 작업 트리 깨끗(P0 · P1 · P1 보완 커밋 완료) · 남은 일: P2(DB · RLS · RPC + Integration) 시작 — 먼저 Docker(WSL2) · Supabase CLI 설치 확인 후 `supabase start`, 서버 SQL이 tests/cases/*.json을 읽게 하기, NaN · 존재하지 않는 날짜 검증은 RPC에서 · 막힌 것: 없음
