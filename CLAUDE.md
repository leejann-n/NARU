# NARU (나르 · なる) — Claude Code 작업 규칙

> 소리 내어 말하면, 원어민이 평가해 주는 한일 언어교환 앱.
> "말은 직접 해 봐야 는다. / 話せるように、なる。"

이 파일은 매 세션 자동으로 읽힌다. 자세한 내용은 `docs/`를 참조한다.

## 1. 진실의 원천

| 무엇 | 파일 |
|---|---|
| 최초 요구사항 원문 (수정 금지) | `PRD.md` (원본: `docs/NARU.pdf`) |
| 원문과 다른 점 · 모호 · 누락 · 개발자 임의 결정 (제출용, 모두 확인 대기) | `DECISION.md` |
| 개발자 해석 · 보완 노트 (왜 · 누구 · 목표/비목표) | `docs/PRD-dev-notes.md` |
| 기능 62개 (기획서 51 + 추가 11, ID · 수용 기준 · 확인 방법) | `docs/SPEC.md` |
| **모든 숫자 · 도메인 규칙** | `docs/RULES.md` → 코드는 `src/core/constants.ts` 한 곳 |
| 데이터 모델 · RPC · Edge Functions | `docs/DATA_MODEL.md` |
| 디자인 시스템 | `docs/DESIGN.md` |
| 설계 결정 상세 기록 (ADR-001~024) | `docs/DECISIONS.md` |
| 외부 준비물 (키 · 계정 · 법률 문구) | `docs/OPEN_QUESTIONS.md` |
| 완성 기준 | `docs/CHECKLIST.md` |
| 진행 상황 | `docs/PROGRESS.md` |
| 화면 참고 이미지 | `docs/screens/*.png` — UI 작업 전 해당 이미지를 Read로 직접 본다 |

## 2. 기술 스택 (바꾸려면 ADR)

- 앱: Expo (expo-router) · React Native · TypeScript strict — iOS · Android · 웹 한 코드
- UI: react-native-reanimated · expo-haptics · lucide-react-native · Pretendard / Pretendard JP
- 오디오: expo-audio (m4a)
- 서버: Supabase — Postgres · RLS · RPC · Storage(비공개) · Auth(Google · Apple · 이메일) · Realtime · Edge Functions · pg_cron
- AI: Claude API (`claude-haiku-5-5`), Edge Function에서만 호출
- 테스트: `node:test`(Unit) · Playwright(E2E, 웹 빌드) · 로컬 Postgres(Integration)
- 배포: 웹 공개 + EAS build

## 3. 아키텍처 원칙 — "규칙은 한 곳에, 테스트로 지킨다"

1. **순수 규칙 계층** `src/core/` — UI · 네트워크 없는 순수 TS. Unit 테스트 대상.
2. **서버가 최종 판정** — 토큰 · 한도 · 중복 · 차단 · 그룹 · 계정 상태 · 권한은 Postgres RPC + RLS에서 재검사. 클라이언트 검사는 UX용.
3. **판정 함수는 하나씩**
   - 상호작용 가능? → TS `canInteract(a, b)` / SQL `naru_can_interact(a, b)` (같은 그룹 AND 차단 아님 AND 둘 다 활성)
   - 쓰기 가능한 계정? → `naru_assert_active()` (모든 쓰기 RPC 첫 줄)
   - 토큰 · XP · RP 지급/차감? → 내부 전용 `grant_reward()` 하나만 (anon · authenticated 호출 불가)
   - 관리자? → `naru_is_admin()`
4. **원자성** — 토큰 차감이 들어간 동작은 한 트랜잭션. 잔액 부족이면 아무것도 바뀌지 않는다.
5. **TS · SQL 같은 케이스표** — `tests/cases/*.json`을 양쪽 테스트가 읽는다.
6. **화면은 얇게** — `app/`은 조립만, 로직은 `src/features/<영역>/`.

```
app/                 # expo-router: (auth) (onboarding) (tabs: home learn exchange my) league notifications admin suspended
src/core/            # 순수 규칙 + constants.ts
src/features/<영역>/  # auth consent home notifications learn daily reward exchange ai league safety admin
src/ui/              # tokens.ts · 컴포넌트 (DESIGN.md 6장)
src/i18n/            # ko.json · ja.json
src/lib/             # supabase · audio · time(KST) · haptics
supabase/migrations/ supabase/functions/ supabase/seed.sql
legal/               # 약관 · 개인정보처리방침 초안 (ko/ja)
tests/unit/ tests/integration/ tests/cases/ e2e/
```

## 4. 절대 규칙 (어기면 작업 실패)

**데이터 · 보안**
- 비밀값(`.env*`, service_role 키, Claude API 키)과 **실제 음성 파일은 Git에 두지 않는다.** 클라이언트에는 anon key만.
- 모든 public 테이블 RLS on. 규칙 걸린 쓰기는 RPC로만.

**미성년자 보호**
- 만 14세 미만 가입 불가. 생년월일 · 성별은 본인만 조회.
- 미성년 ↔ 성인은 추천 · 친구 신청 · 채팅 · 음성 평가 · 리그 목록 · 프로필 열람 **어디서도 만나지 않는다.** 예외 없이 `canInteract`로 판정.
- 미성년 채팅은 링크 · 연락처 전송 차단.

**동의**
- 필수 동의 없이 가입 불가. 음성 동의 없이 녹음 화면 진입 불가. 녹음마다 공개 범위 선택(기본 "평가자에게만").
- 동의는 종류 · 버전 · 시각을 기록. 음성은 AI로 보내지 않는다.

**신고 · 제재**
- 불법 촬영물 · 성매매 유도 · 미성년자 대상 성적 접근 = 중대 신고 → 즉시 숨김 + 제한, 신고자 2명 이상 즉시 정지. 영구 정지 계정은 재가입 차단.
- 채팅은 텍스트만 (이미지 · 영상 · 파일 전송 기능을 만들지 않는다).

**AI 표시**
- AI가 만든 텍스트는 반드시 `<AiContent>`로 렌더링 (자동 배지: AI 캐릭터 · AI 예시 · AI 교정 · AI 번역 · AI 초안).
- AI는 원어민처럼 보이지 않고, 음성 평가 · 추천 · 리그에 등장하지 않는다.

**제품**
- 비목표는 구현하지 않는다: 토큰 현금화 · 거래 / 미성년자–성인 1:1 연결 / 동의 없는 녹음 · 개인정보 공개 / AI 숨기기.
- 추천에 외모 · 나이 · 성별을 쓰지 않는다 (입력 타입에도 넣지 않는다).
- 시간은 UTC+9, `src/lib/time.ts`만 사용.

**디자인**
- 색 · 글자 · 간격은 `src/ui/tokens.ts`만. 하드코딩 금지. 그라데이션은 리그에만.
- 모든 UI 문자열은 i18n 키 (ko · ja 둘 다).
- 화면마다 로딩(스켈레톤) · 빈 상태 · 오류 상태를 만든다.

## 5. 작업 방식

- 시작 시: `docs/PROGRESS.md` 확인 → 이번 작업의 기능 ID 선언 → 관련 `docs/screens/` 이미지와 `DESIGN.md` 확인.
- 규칙 기능은 **테스트 먼저** → 실패 확인 → 구현 → 통과.
- **문서에 없는 세부 사항은 멈추지 말고 결정한다.** 기준: 비목표 · 절대 규칙 > 사용자 안전 > 학습 경험 > 구현 단순함. 결정은 `docs/DECISIONS.md`에 짧은 ADR로 남기고, 제출용 루트 `DECISION.md`에도 DEC 항목(확인 대기)으로 추가한 뒤 끝에 보고한다. `PRD.md`(원문)는 수정하지 않는다. 단, 절대 규칙을 바꾸는 결정은 먼저 묻는다.
- 외부 준비물(`OPEN_QUESTIONS.md` EXT-*)이 없으면 mock · 환경변수 자리 · TODO를 만들고 계속 진행.
- UI를 만든 뒤에는 Playwright 스크린샷(375×812, 라이트 · 다크 · 일본어)을 찍어 직접 확인하고 다듬는다.
- 기능 하나 끝날 때마다 `docs/PROGRESS.md` 체크. 커밋 메시지에 기능 ID: `feat(D-03): 공개 범위 선택 후 평가 요청`.
- ADR은 항상 `docs/DECISIONS.md`의 "템플릿" 블록 위에 추가한다.

## 6. 완료 조건 — 다섯 개 모두 통과

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint
npm run test        # node:test (unit + integration)
npm run export:web  # npx expo export --platform web
npm run e2e         # playwright
```

테스트 목표(최소): Unit 90 · E2E 20 · Integration 4. (기획서 70 · 15 · 2를 넘는다)
