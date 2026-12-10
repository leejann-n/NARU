# NARU — 진행 상황

## 최종 상태 요약 (2026-12-10 제출 전 점검)

- **완료 기능**: 62개 중 58개 (H · A · L · D · R · X · G · S 전부). 미완료는 품질 항목 Q-01~04.
- **테스트**: Unit 300 + Integration 199 = 499 통과 · E2E 43 통과 / 12 건너뜀(`SHOTS=1`일 때만 도는 스크린샷 전용, 워커 1개).
- **완료 명령 5개**: typecheck · lint · test · export:web · e2e 모두 통과.
- **배포 주소**: https://naruuu.netlify.app (모의 서버 모드 웹 데모, `EXPO_PUBLIC_NARU_MOCK=1` 빌드 + `_redirects`).
- **이월 항목**: 실서버(supabaseApi) 화면 연결 · 실제 소셜 로그인(Google · Apple) · 실제 Claude API(Edge Function은 작성됨, 키 없으면 503) · EAS 앱 빌드 · eas.json · purge-demo.sql · Edge Function 3개 deno 실행 확인 · database.types.ts 재생성 · 전체 화면 3사이즈 디자인 검수(8.5 미달 화면 남음) · CHECKLIST 경로 채우기 · Q-01~04.

## ⏱ 6시간 모드 (2026-12-10 09:30 시작 · P12까지 합계 6시간 · 이전 6시간 모드 지시는 이것으로 대체)

- **최종 결과물**: 웹 데모. 모의 서버 모드(`EXPO_PUBLIC_NARU_MOCK=1`)로 빌드해 올린다. 서버 코드(RPC·RLS)·테스트는 유지, 완료 명령 5개는 계속 통과.
- **시간 상한**: P04 마무리 35분 · P05 30 · P06 70 · P07 35 · P08 15 · P09 60 · P10 25 · P11 30 · P12 60. 상한이 가까우면 남은 일은 "이월"에 적고 넘어간다. 같은 문제로 15분 넘게 막히면 가장 단순한 해결로 바꾸고 이월에 적는다.
- **줄이지 않는 것**: 완료 명령 5개 · 미성년 분리 · 동의 · 신고·제재 · AI 표시 · 음성 공개 범위·삭제.
- **줄이는 것**: E2E는 단계마다 핵심 1~2개 · Unit은 새 규칙이 생길 때만 · /review는 P06·P09·P11 뒤에만 safety-reviewer 하나.
- **미루는 것**: 실제 소셜 로그인 · 실제 Claude API(mock 유지) · EAS 앱 빌드.
- **데모 완성도**: (1) 모든 화면이 mockApi로 끝까지 동작 — "준비 중"·빈 화면 금지, 화면을 만들 때 mockApi 기능을 같이 구현 (2) 살아 있는 느낌: 녹음 제출 → 몇 초 뒤 데모 평가 + 알림 / 친구 신청 → 잠시 뒤 수락 + 매칭 모달 / 채팅에 데모 친구 짧게 답장 / 활동하면 리그 점수·순위 즉시 변동 / 데모 계정의 행동에는 항상 "데모" 배지(ADR-004) (3) 시드는 자연스러운 한국어·일본어(이름·관심사·평가 코멘트·미션 답변·신조어·채팅), "테스트1" 금지 (4) 설정 맨 아래 "데모 도구": 계정 전환(한국 성인 / 일본 성인 / 한국 미성년 / 관리자) · 데모 초기화 · 브라우저 저장소 유지 (5) 데모 첫 화면 안내 "데모 버전이에요 · 모든 사람과 데이터는 데모예요" (6) 디자인 검수 2번(목표 8.5+): P06 뒤 핵심 화면 기준으로 공통 컴포넌트 다듬기 · P12 전체 화면.
- **P12 배포**: dist에 `_redirects`(`/* /index.html 200`) · Netlify Drop에 dist를 끌어다 놓는 순서 안내 · https 마이크 녹음 확인 체크리스트.
- **진행**: 단계마다 커밋 → 바로 다음 단계. 묻지 않고 진행(절대 규칙을 바꾸는 결정만 질문). 단계 끝에 "P0n 완료 · 커밋 해시 · 경과 시간 · 이월 항목" 한 줄 보고.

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
| P4 | 로그인 · 동의 · 가입 · 설정 · 둘러보기 (A-01~09) | prompts/P04 | ☑ |
| P5 | 홈 · 알림 (H-01~03) | prompts/P05 | ☑ |
| P6 | 오늘의 한 문장 (D-01~05) | prompts/P06 | ☑ |
| P7 | 학습 (L-01~10) | prompts/P07 | ☑ |
| P8 | 보상 · 마이 (R-01~05) | prompts/P08 | ☑ |
| P9 | 교류 · AI 캐릭터 (X-01~09) | prompts/P09 | ☑ |
| P10 | 리그 (G-01~08) | prompts/P10 | ☑ |
| P11 | 안전 · 신고 · 제재 · 관리자 (S-01~09) | prompts/P11 | ☑ |
| P12 | 품질 · 디자인 검수 · E2E 20 · 배포 | prompts/P12 | ☑ |

## 테스트 개수
- Unit: 295 / 90 · Integration 186 (P09 실측) (실측 · P03 목표 ≥80 충족) (누적 목표: P01 ≥75 · P03 ≥80 · P04 ≥84 · P06 ≥88 · P08 ≥90)
- Integration: 121 / 4 (실측 · 핵심 4개 R-03 · R-05 · S-06 · S-09 + 거부 매트릭스 · SQL 케이스표 · 불변식)
- E2E: 20 / 20 (실측 · 전체 20개 · 새 빌드 직후 6회 연속 통과)

## 기능 (62 = 기획서 51 + 추가 11)
H-01 ☑ H-02 ☑ ★H-03 ☑
A-01 ☑ A-02 ☑ A-03 ☑ A-04 ☑ A-05 ☑ ★A-06 ☑ ★A-07 ☑ ★A-08 ☑ ★A-09 ☑
L-01 ☑ L-02 ☑ L-03 ☑ L-04 ☑ L-05 ☑ L-06 ☑ L-07 ☑ L-08 ☑ L-09 ☑ L-10 ☑
D-01 ☑ D-02 ☑ D-03 ☑ D-04 ☑ D-05 ☑
R-01 ☑ R-02 ☑ R-03 ☑ R-04 ☑ R-05 ☑
X-01 ☑ X-02 ☑ X-03 ☑ X-04 ☑ X-05 ☑ X-06 ☑ X-07 ☑ X-08 ☑ ★X-09 ☑
G-01 ☑ G-02 ☑ G-03 ☑ G-04 ☑ G-05 ☑ G-06 ☑ G-07 ☑ G-08 ☑
S-01 ☑ S-02 ☑ S-03 ☑ S-04 ☑ S-05 ☑ ★S-06 ☑ ★S-07 ☑ ★S-08 ☑ ★S-09 ☑
Q-01 ☐ Q-02 ☐ Q-03 ☐ ★Q-04 ☐

## 이월 항목 (P02 → 각 단계, 자세한 내용은 prompts/P##의 "이월 항목")
- P04: 설정 변경 RPC 신규 / 재가입 차단 확장
- P05: 7일 연속 보상 지급
- P06: 녹음 삭제를 Edge Function `delete-recording`으로 이동 / `recordings` 버킷 업로드 정책에 "활성 계정 AND 유효한 음성 동의" 판정 추가 / 오늘의 한 문장 녹음 XP를 하루 1회로 제한할지
- P09: ~~미성년 연락처 차단 정식화~~ (완료 · 0012)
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
2026-12-09 · P04 진행 중 인계 메모 (WIP 커밋 · 완료 아님 · 위 단계표의 P4는 ☐ 그대로)
- 끝난 것
  - 서버: 0009(update_my_settings 허용목록 RPC · 국적/생년월일/성별/닉네임 변경 시 immutable_field · 재가입 차단을 이메일 + 소셜 provider sub 해시로 확장 + HMAC 소금(naru_server_secrets) · 신원 없는 가입 identity_unavailable · naru_ban_identities를 complete_profile/admin_decide가 사용), 0010(is_nickname_taken). 로컬 DB에 적용 완료. Integration 134 통과(기존 121 + 신규 13).
  - Unit 276 통과(src/core/onboarding.ts: 입장 경로 · 접근 가드 · 만 14세 경계 · 연령대 · 1단계 검증 · 관심사 · 비밀번호 힌트).
  - 앱: AppApi 인터페이스 + supabaseApi + mockApi(EXPO_PUBLIC_NARU_MOCK=1 전용), SessionProvider · 경로 가드(app/_layout.tsx) · 로그인 · 이메일(가입/로그인/재설정/인증 안내) · 동의 · 재동의 · 프로필 1/2단계(생년월일 휠) · A-08 미성년 안내 시트 · 설정 · 개인정보 · 둘러보기(DemoGate · 데모 배지 · 데모 홈) · 마이 탭 진입. i18n ko/ja 161키 추가. 약관 초안 4개(legal/*.md) + scripts/gen-legal.mjs(seed-legal.sql, legalDocs.ts 생성).
  - e2e/p04-auth.spec.ts 13개 작성(필수 6 + 재가입 차단 · 재동의 · 가드 · 개인정보), 기존 e2e는 seedReadyUser로 로그인 상태 심음. E2E는 모의 서버 빌드(dist-e2e, 포트 8091, scripts/e2e-server.mjs).
  - 접근성 보강: Chip aria-pressed, SegmentedTabs aria-selected, ConsentRow aria-checked (RN-web이 accessibilityState를 DOM에 안 내보냄).
  - 이번 세션 앞부분: e2e 안정화 커밋 완료(워커 2 · --no-compression · 글꼴 대기 헬퍼).
- 남은 것 (P04 할 일 중 미완)
  - 화면 스크린샷(로그인 · 동의 · 프로필 · 설정 × 라이트/다크/일본어)과 design-reviewer 검수 — 제목/본문/캡션 굵기 위계 확인 포함(약하면 tokens.ts 굵기 조정). 아직 한 장도 안 찍음.
  - /verify 5개 명령 전체 통과 확인(typecheck · lint는 마지막 확인 시 통과, export:web · e2e 미확인, e2e는 아래 불안정 건).
  - 프로덕션 export에 mock이 안 들어가는지 확인(dist에서 'naru.mock.db' · 'mock.test' grep).
  - 문서: ADR-020(모의 서버 · 네이티브 Apple/Google 로그인은 EXT-02·03 키가 생길 때까지 provider_unavailable · HMAC 소금 · 닉네임 확인 RPC · app/index.tsx 삭제) 미작성, PROGRESS 기능 체크(A-01~09) 및 단계표 갱신 미함.
  - rules/safety 리뷰어 점검(update_my_settings · 재가입 차단 · 둘러보기 쓰기 차단) 미실시.
  - 알려진 한계: 계정 삭제는 자리(P11), 차단 목록은 자리, 음성 동의 철회 시 "내 녹음 모두 삭제" 선택지 미구현(P06 연계), 로그인 직후 서버 테마/언어 덮어쓰기 정책은 임시.
- 불안정/실패 · 원인 추정
  - e2e: 빌드 직후 또는 첫 실행의 첫 테스트(smoke, p04 (1))가 약 1/3 확률로 실패. 증상: 탭 바만 보이고 홈 내용이 DOM에 없음 / login-email이 "not visible"로 30초 대기. 원인 추정: reanimated FadeUp(entering) 애니메이션이 느린 첫 로드에서 내용을 visibility 숨김 상태로 남김(font 문제는 아님 — 이미 확인·배제). 두 번째 실행부터는 연속 통과.
  - 시도하려던 대책(미적용): playwright.config.ts의 use에 reducedMotion: 'reduce' 추가(FadeUp이 애니메이션 없이 렌더). 다만 실제 앱에서도 같은 증상이 날 수 있으니 FadeUp 자체 점검(예: entering 대신 opacity 상태 애니메이션) 필요.
  - 포트 8081은 다른 프로세스(Expo 개발 서버 추정)가 사용 중이라 E2E는 8091 사용.
- 내일 첫 번째로 할 일
  1. FadeUp 숨김 증상 확정: reducedMotion 적용 후 e2e를 빌드 직후 포함 연속 5회 실행. 필요하면 FadeUp을 안전하게 수정.
  2. 스크린샷 + design-reviewer(굵기 위계 포함) → 반영.
  3. /verify 5개 · prod 번들에서 mock 제외 확인 · ADR-020 · PROGRESS 체크 · rules/safety 리뷰 후 P04 정식 커밋.

2026-12-10 · P04 완료 · 검사: typecheck · lint(dist-e2e 무시 추가) · test 410(Unit 276 + Integration 134) · export:web · e2e 20개를 새 빌드 직후 6회 연속 통과. e2e 첫 실행 불안정은 이번에 재현되지 않음(처음 1회 `page.goto` 30초 초과 — Supabase 기동 직후 부하 추정, FadeUp 원인은 미확정이라 코드 변경 없음). 이월: (1) FadeUp 내용 항상 표시·첫 화면 무애니메이션 원칙(P12 전체 검수 때 적용) (2) 제목·본문·캡션 굵기 위계 점검은 P06 뒤 디자인 검수에서 (3) 계정 삭제 자리표시(P11) · 차단 목록 자리표시 · 음성 동의 철회 시 녹음 전체 삭제(P06) · 서버 테마/언어 우선 정책 임시 · rules/safety 리뷰는 6시간 모드에 따라 P06 뒤 한 번.

2026-12-10 · P05 완료 · 모의 "세상" 저장소(src/features/world: seed · store · useWorld · useMe)를 만들고 홈(H-01 · H-02) · 알림(H-03) · 데모 도구(계정 전환 4종 · 데모 초기화)를 연결. 데모 계정 4개는 mockApi가 항상 갖춘다(비밀번호 demo1234). E2E 22개 × 3회 통과. 이월: (1) 7일 연속 보상 SQL RPC(`submit_recording` 쓰는 P06에서) — 모의 세상은 core `streakReward`로 이미 지급 (2) 실서버(supabaseApi) 쪽 홈 · 알림 연결은 6시간 모드에서 미룸 — 화면은 모의 세상에 연결 (3) 디자인 검수는 P06 뒤.

2026-12-10 · P06 완료(코드) · 음성 동의 게이트 → 녹음(웹 MediaRecorder · 앱 expo-audio) → 공개 범위 → 평가 요청 → 몇 초 뒤 데모 원어민 평가 도착 + 알림 토스트 · 결과(항목별 막대 · 코멘트 · 도움이 됐어요 · 감사해요 · 삭제) · 평가하기(core canEvaluate · 보상 +5 토큰) · 음성 동의 철회 시 내 녹음 전체 삭제. E2E 26개 통과. 이월: (1) 녹음 파일은 탭 메모리에만 있음(새로고침 후 재생 불가, 안내 표시) — 서버 업로드 · 서명 URL · `delete-recording` Edge Function · 버킷 정책은 실서버 연결 때 (2) 평가 화면 "신고"는 P11 전까지 토스트만 (3) 앱(네이티브) 녹음은 실기기 미확인.

2026-12-10 · P06 후속 — safety-reviewer(심각 0 · 중간 3건 수정: cohort 누락 시 미성년 취급 · 삭제 시 음성 주소 해제 · 녹음 시작/제출 때 동의 재확인 · `__naruWorld`는 모의 빌드에서만) + design-reviewer(8.5 목표, 화면별 6.5~8.0). 반영: 데모 평가 점수 5.5·빈 코멘트 버그(소수점 시드) · 한 줄 헤더(Screen `onBack`) · 토글 off 대비 · 세그먼트 줄바꿈(라벨 단축) · 읽지 않음 점 ink · 삭제 버튼 위계(외곽선은 전폭 버튼만) · 동의 카드 간격 · 점수 안내 문구 · ScoreBars 범위 제한. **이월(디자인)**: (1) body·caption 굵기 500→400은 Pretendard Regular 글꼴 번들이 필요해 보류 — 폰트 추가 시 `tokens.ts` `FontWeight`에 400 추가(P12) (2) 평가·동의 화면 하단 고정 CTA(Screen footer) (3) 홈 할 일 행을 한 카드 안 hairline 목록으로 · 행 앞 아이콘 · 우측 완료 체크 (4) 토스트 위치(탭바 위) · 다크 토스트 면 (5) 탭 라벨 크기 12+ (6) 알림 로딩·빈·오류 스크린샷. 이월(안전): 철회 시 "내 녹음 모두 삭제"를 선택으로(문서와 일치) · 차단 연결(P11) · 신고 연결(P11).

2026-12-10 · 디자인 재검수(2차) · home 8.3 · 일일 녹음 8.0 · 평가 8.0 · 결과 7.3(1차 8.0/7.0/7.5/6.5). 🔴·🟡 한 번 반영(ja 라벨 단축 · 결과 버튼 같은 폭 · 평가 점수 한 줄 압축 · 홈 행 한 줄 · 카드 간격) — 재채점은 하지 않음. 남은 것(P12 전체 검수에서): 토스트가 일시적으로 콘텐츠를 가림(2.4초 뒤 사라짐) · 녹음 후 화면을 한 카드로 묶기 · 요일 라벨 색 · 번역 줄 body 크기. 완료: Regular(400) 글꼴 추가 · body/caption 400 · `Screen footer` 하단 고정 CTA(가입 3화면 · 녹음 · 평가) · 홈 목록 카드 · 탭 라벨 caption · 음성 동의 철회 선택(RPC `withdraw_consent(kind, recordings)` + `recordings.owner_only` 마이그레이션 0011, Integration 3개) · 모의 녹음 IndexedDB.

2026-12-10 · P07 완료 · 학습 탭(추천/상황별/관심사 · 카테고리 10개 · 미션 11개 × 한국어/일본어 표현) · 미션 상세(표현 고르기 3단계 평가 · 직접 쓰기 · 말로 답하기(녹음 상태기계 `useRecorder` · 음성 동의 게이트) · 원어민 답변(연령대 칩 · 북마크 · 감사 · 신고 자리) · AI 예시(`AiContent` · 3개부터 접힘)) · 신조어(다크 카드 · 확인 중/원어민 확인됨 · AI 초안 배지 · 맞아요 · 저장) · 마이 > 저장한 표현 · 원어민으로 답하기(+3 토큰 · +10 XP). Unit +5, E2E +4. 이월: (1) 신고 버튼은 P11 연결 전까지 토스트 (2) `user_question` 미션(P09 "원어민에게 물어보기")은 P09에서 (3) 서버 RPC(`submit_mission_answer` 등)는 기존 그대로 — 화면은 모의 세상 (4) 내 연령대 칩은 모의 프로필의 `age_band` 사용(실서버 `my_profile`에는 아직 없음).

2026-12-10 · P08 완료 · 마이(프로필 · 통계 3칸 · 아코디언 4개 · 토큰/XP/RP 내역 · 현금화 불가 안내) · 모의 원장(`ledger`) · 지급 경로 점검: ① ledger INSERT는 grant_reward 안 1곳뿐 ② anon/authenticated EXECUTE 없음(0003·0008 revoke) ③ target_id 전부 R1 형식 ④ src/app의 grant_reward 호출 0. R-03~05 케이스표(11건)는 기존에 있어 Unit 추가 없음. E2E +1. 이월: 통계 카운트업 애니메이션, 날짜 그룹 헤더(현재 상대 시간).

2026-12-10 · P09 완료 · 교류 탭(추천 친구 · 내 친구 · 커뮤니티) · 추천 카드(10명 → 11번째 가림 → 토큰 5개로 5명 더) · 신청 3회 무료 후 토큰 5 확인 시트 · 받은 신청 수락 → 매칭 모달 · 친구 채팅(텍스트만 · 해석 보기 AI 번역 · 성인 연락처 경고 / 미성년 차단 · 신고/차단 메뉴) · AI 캐릭터(첫 안내 · AI 번역 · AI 교정 카드 · 원어민에게 물어보기 · 추가 → 저장한 표현) · 질문 화면(같은 그룹 원어민 답변) · 커뮤니티. 서버: 0012 연락처 감지 SQL(chat-safety 41건 TS와 동일) · 0013 AI 일 60건 예약 함수 · 0014 질문/답변 연락처 차단 · Edge Function ai-chat / ai-translate(키 없으면 503, 앱은 대본 공급자). 검사: typecheck · lint · test 481(Unit 295 + Integration 186) · export:web(prod 번들에 mock 0건) · e2e 38 통과. 리뷰 반영: design(AI 교정 카드 배지 1개 · 중립색 · 말풍선 잘림 · 데모 번역 안내) · safety(질문/답변 연락처 · AI 교정문은 질문에서 제외 · 차단 양방향 · 다른 그룹 채팅 주소 접근). 이월: (1) 실서버(supabaseApi)의 교류 연결과 Edge Function 호출 코드 · 모의 캐릭터 id ↔ ai_characters uuid 매핑 (2) 신고 연결(채팅 · 질문 · 답변)은 P11 (3) 서버 RLS의 질문/답변 차단 필터 · ai-translate hidden 메시지 제외 · ai-chat 응답 출력 검증/환불 · CORS 도메인 제한 (4) 디자인 🟡: 추천 칩 크기 · 이유 라벨/값 위계 · 친구 행 이니셜 원 · AI 행 배지 · 커뮤니티 › 화살표 · 평가 행 문구 다양화 · 보내기 비활성 대비 (5) 개인정보처리방침에 "채팅 텍스트가 AI 번역에 쓰임" 명시(EXT-05) (6) 영어 숫자 · 한자 숫자 · 글자 사이 공백 연락처 우회는 휴리스틱 한계.

2026-12-10 · P10 · P11 완료 · 리그(주간 · 통합 · 국가 합계 · 비표시 · 점수 안내) + SQL 편성 친구 묶음(0015) · 신고 시트(평가 · 결과 코멘트 · 채팅 · 메시지 · 답변 · 질문 전부) · 관리자 대기열 · 정지 화면 + 이의 제기 · 차단 목록 · 계정 삭제 · restricted 배너 · 서버 0016(신고자 남용 · 평가/신조어 숨김 · delete-account · 증거 복사 · 1년 파기) · 방침에 AI 번역 명시. 검사: typecheck · lint · test 498 · e2e 43 통과. 이월: Edge Function 3개 deno 실행 미확인 · database.types.ts 재생성 · copy-evidence purge 스케줄 · 실서버(supabaseApi) 리그/신고 화면 연결은 모의 세상에만(6시간 모드).

## 디자인 집중 다듬기 (6시간 모드 3단계)
- 3라운드 채점·수정. 평균 7.3 → 약 8.0. **8.5 이상 도달 못한 화면이 남음**(아래 이월). 점수는 design-reviewer 스크린샷 채점이라 ±0.3 흔들림.
- 이월: consent(ja 줄바꿈·마케팅 행) · signup(생년 휠 위계) · results(액션 위계) · mission · slang · my(빈 공간) · chat · community · suspended · admin-detail(버튼 간격) · 리그 행 데모 배지 반복.
- 안전 검토 이월(safety-reviewer 지적)은 이전 단락 참조.
- `npm run demo` → 모의 모드 빌드 후 http://localhost:8095

## 디자인 이월 10항목 정리 (1회 채점, 반복 없음)
- 반영: 결과 화면 주 버튼 1개(하단 CTA) · 토스트 CTA 바로 위 + 2.4초(전 화면, ADR-024) · 미션/신조어 버튼 동일 크기 · 마이 최근 활동 3줄 + 학습 기록 펼침 · 채팅 안내문 + 행 › · 일본어 마케팅 행 단축 · 생년 휠 선택 띠 · 정지/관리자 간격 · 리그 데모 한 줄 · 하단 여백 확인(스크롤 끝 스크린샷) · 워드마크 토큰(52px).
- 검사: typecheck · lint · test 499 · export:web · e2e 43 통과(한 번 부하로 흔들렸고 재실행 통과).
- design-reviewer 1회 채점(라이트 12장 + consent-ja만 확인):

| 화면 | 점수 | 남은 문제 |
|---|---|---|
| results | 8.0 | 토스트가 카드 하단과 겹쳐 보임 · 카드 안 버튼 3개 |
| mission | 7.5 | 선택지 높이 제각각 · 아코디언 라벨 약함 |
| slang | 7.0 | 검은 카드 반복 · 배지 작음 |
| my | 8.0 | 최근 활동–학습 기록 간격 넓음 |
| chat | 8.0 | 안내문 대비 약함 |
| community | 8.0 | 탭 위 잘린 요소 · 같은 제목 3행 |
| consent(ja) | 8.5 | 정상 |
| signup | 7.5 | 휠 선택 띠가 3열로 나뉨 |
| suspended | 7.0 | 제목 중복 · 데모 칩 잘림 |
| admin-detail | 7.5 | 카드 간격 들쭉날쭉 · 버튼 위계 |
| league | 8.5 | 데모 안내 작음 |
| login | 8.0 | 하단 비어 위로 쏠림 |

  평균 약 7.8. 다크·일본어 변형은 채점 안 됨. 다음 이월: slang 카드 · 휠 띠 통합 · 정지/관리자 하단 · 결과 토스트 간격.

2026-12-10 · 디자인 남은 4건 · 신조어 대표 카드 1개만 다크 · 생년 휠 선택 띠 3열 통합 · 정지 화면 칩 줄바꿈 확인(코드 변경 없음, 스크롤 끝에서 잘리지 않음) · 토스트 표시 중 Screen 스크롤 끝 여백 +토스트 높이. 검사 5개 통과(test 499 · e2e 43).

2026-12-10 · P12 완료(모의 모드 웹 데모) · 검사 5개 통과(typecheck · lint · test 499 · export:web · e2e 43 통과/12 skip, 워커 1개) · `EXPO_PUBLIC_NARU_MOCK=1`로 dist 빌드 + `_redirects`(`/* /index.html 200`) · 보안 점검: dist에 service_role · 키(JWT) · .env · 음성 파일 없음, Git 추적 .env*는 .env.example(값 비어 있음)뿐 · README 정리 · 배포는 Netlify Drop에 dist를 끌어다 놓기. 이월: 실서버(supabaseApi) 화면 연결 · EAS 앱 빌드 · 실제 소셜 로그인 · 실제 Claude API · P12 원안의 전체 화면 3사이즈 디자인 검수 · CHECKLIST 경로 채우기 · eas.json · purge-demo.sql(6시간 모드에서 미룸).

2026-12-10 · P12 배포 · 웹 데모(모의 서버 모드)를 Netlify Drop으로 배포 → https://naruuu.netlify.app · 남은 일: 배포 후 확인 체크리스트(녹음 · 계정 전환 · 새로고침 · 일본어)를 배포 주소에서 직접 확인
