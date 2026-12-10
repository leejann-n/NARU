<div align="center">

# NARU · 나르 · なる

**소리 내어 말하면, 원어민이 평가해 주는 한일 언어교환 앱**
「話せるように、なる。」

[![웹 데모 열기](https://img.shields.io/badge/%F0%9F%9A%80_%EC%9B%B9_%EB%8D%B0%EB%AA%A8_%EC%97%B4%EA%B8%B0-naruuu.netlify.app-1c1c1c?style=for-the-badge)](https://naruuu.netlify.app)

![Expo](https://img.shields.io/badge/Expo-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native-20232a?logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3ecf8e?logo=supabase&logoColor=white)
![Tests](https://img.shields.io/badge/tests-542_passing-2da44e)

</div>

> 데모는 **모의 서버 모드**로 동작해요. 모든 사람과 데이터는 데모이고, 데이터는 내 브라우저에만 남아요.

말은 직접 해 봐야 늡니다. NARU에서는 오늘의 한 문장을 소리 내어 녹음하면 상대 언어의 원어민이 발음 · 자연스러움을 평가해 주고, 나도 반대 언어를 배우는 사람의 말을 평가하며 토큰을 모읍니다.

## 스크린샷

| | | | |
|:-:|:-:|:-:|:-:|
| <a href="docs/images/01-login.png"><img src="docs/images/01-login.png" width="190" alt="로그인"></a><br><sub>로그인</sub> | <a href="docs/images/02-home.png"><img src="docs/images/02-home.png" width="190" alt="홈"></a><br><sub>홈</sub> | <a href="docs/images/03-daily-record.png"><img src="docs/images/03-daily-record.png" width="190" alt="오늘의 한 문장 녹음"></a><br><sub>오늘의 한 문장 녹음</sub> | <a href="docs/images/04-results.png"><img src="docs/images/04-results.png" width="190" alt="평가 결과"></a><br><sub>평가 결과</sub> |
| <a href="docs/images/05-mission.png"><img src="docs/images/05-mission.png" width="190" alt="학습 미션"></a><br><sub>학습 미션</sub> | <a href="docs/images/06-exchange.png"><img src="docs/images/06-exchange.png" width="190" alt="교류 추천"></a><br><sub>교류 추천</sub> | <a href="docs/images/07-chat.png"><img src="docs/images/07-chat.png" width="190" alt="친구 채팅"></a><br><sub>친구 채팅</sub> | <a href="docs/images/08-ai-character.png"><img src="docs/images/08-ai-character.png" width="190" alt="AI 캐릭터"></a><br><sub>AI 캐릭터</sub> |
| <a href="docs/images/09-league.png"><img src="docs/images/09-league.png" width="190" alt="리그"></a><br><sub>리그</sub> | <a href="docs/images/10-home-dark.png"><img src="docs/images/10-home-dark.png" width="190" alt="다크 모드 홈"></a><br><sub>다크 모드 홈</sub> | <a href="docs/images/11-home-ja.png"><img src="docs/images/11-home-ja.png" width="190" alt="일본어 홈"></a><br><sub>일본어 홈</sub> |   |

## 데모 사용법

이 저장소의 웹 빌드는 **모의 서버 모드**(`EXPO_PUBLIC_NARU_MOCK=1`)로 동작하는 데모입니다. 서버 · 계정 · 데이터는 모두 데모이며, 데이터는 브라우저 저장소에만 남습니다.

1. 첫 화면의 안내("데모 버전이에요")를 확인하고 **둘러보기** 또는 데모 계정으로 로그인합니다.
2. **마이 → 설정 → 맨 아래 "데모 도구"** 에서 계정을 바꿀 수 있어요.

   | 계정 | 용도 |
   |---|---|
   | 한국 성인 | 기본 체험 (한국어 사용자 → 일본어 학습) |
   | 일본 성인 | 반대 방향 · 일본어 화면 확인 |
   | 한국 미성년 | 성인과 분리되는 모습 확인 (연락처 전송 차단 등) |
   | 관리자 | 신고 대기열 · 제재 · 이의 제기 처리 |

   데모 초기화 버튼으로 처음 상태로 되돌립니다. 데모 비밀번호는 `demo1234`.
3. 살아 있는 느낌: 녹음을 제출하면 몇 초 뒤 데모 평가와 알림이 도착하고, 친구 신청은 잠시 뒤 수락되며, 채팅에는 데모 친구가 답장하고, 활동하면 리그 점수 · 순위가 바로 바뀝니다. 데모 계정의 행동에는 항상 "데모" 배지가 붙습니다.
4. 녹음은 마이크 권한이 필요하므로 **https 또는 localhost** 에서만 동작합니다. 녹음 파일은 탭 메모리 · IndexedDB에만 있고 서버로 보내지 않습니다.

## 핵심 기능

| | |
|---|---|
| 🎙 **오늘의 한 문장** | 음성 동의 → 녹음 → 공개 범위 선택 → 평가 요청 → 항목별 점수 · 코멘트 · 감사 |
| 📚 **상황 학습** | 상황별 · 관심사별 미션, 표현 고르기 · 직접 쓰기 · 말로 답하기, 신조어(원어민 확인 표시) |
| 🤝 **교류** | 추천 친구 · 친구 신청 · 매칭 · 텍스트 채팅(AI 번역 보기) · AI 캐릭터 · 원어민에게 물어보기 |
| 🏆 **리그** | 주간 리그 · 국가 합계, 활동 점수 기반 순위 |
| 🪙 **보상** | 토큰 · XP · RP 원장, 7일 연속 보상 (현금화 · 거래 불가) |

그 밖에 신고 시트 · 관리자 대기열 · 정지와 이의 제기 · 차단 목록 · 계정 삭제, 한국어 / 일본어 UI, 라이트 / 다크 테마를 지원합니다.

## 안전 설계

- **미성년 분리** — 만 14세 미만은 가입할 수 없고, 미성년과 성인은 추천 · 친구 신청 · 채팅 · 음성 평가 · 리그 · 프로필 열람 어디서도 만나지 않습니다. 판정은 `canInteract` (TS) / `naru_can_interact` (SQL) 한 곳에서 합니다. 미성년 채팅은 링크 · 연락처 전송이 차단됩니다.
- **동의** — 필수 동의 없이 가입할 수 없고, 음성 동의 없이는 녹음 화면에 들어갈 수 없습니다. 녹음마다 공개 범위를 고르며(기본 "평가자에게만"), 동의는 종류 · 버전 · 시각을 기록합니다. 동의를 철회하면 내 녹음을 모두 삭제할 수 있습니다. 음성은 AI로 보내지 않습니다.
- **신고 · 제재** — 불법 촬영물 · 성매매 유도 · 미성년자 대상 성적 접근은 중대 신고로 즉시 숨김 + 제한, 신고자 2명 이상이면 즉시 정지합니다. 영구 정지 계정은 재가입이 차단됩니다. 채팅은 텍스트만 지원합니다.
- **AI 표시** — AI가 만든 텍스트는 항상 `AiContent`로 렌더링되어 배지(AI 캐릭터 · AI 예시 · AI 교정 · AI 번역 · AI 초안)가 붙습니다. AI는 원어민처럼 보이지 않으며 음성 평가 · 추천 · 리그에 나오지 않습니다.
- **서버가 최종 판정** — 토큰 · 한도 · 차단 · 권한은 Postgres RPC + RLS에서 재검사합니다 (모든 public 테이블 RLS on, 보상 지급은 내부 함수 `grant_reward` 하나뿐).

## 아키텍처

"규칙은 한 곳에, 테스트로 지킨다." 화면은 얇게 두고, 모든 규칙은 순수 TypeScript(`src/core`)에 모았습니다. 같은 규칙을 SQL 쪽에서도 다시 검사하고, 두 쪽이 같은 케이스표(`tests/cases/*.json`)를 읽습니다.

```mermaid
flowchart LR
    UI["app/ 화면<br/>expo-router"] --> F["src/features/*<br/>화면 로직"]
    F --> CORE["src/core<br/>순수 규칙 · constants.ts"]
    F --> API{"API 계층"}
    API -- "모의 서버 모드<br/>EXPO_PUBLIC_NARU_MOCK=1" --> MOCK["mockApi · 모의 세상<br/>브라우저 저장소"]
    API -- "실서버 모드" --> RPC["Supabase<br/>RPC · RLS · Storage · Auth"]
    RPC --> PG[("Postgres<br/>naru_can_interact · grant_reward")]
    RPC --> EDGE["Edge Functions<br/>Claude API 호출"]
    CASES[["tests/cases/*.json<br/>같은 케이스표"]] -.-> CORE
    CASES -.-> PG
```

## 품질

| 종류 | 개수 | 도구 |
|---|---:|---|
| Unit | **300** | `node:test` |
| Integration | **199** | `node:test` + 로컬 Postgres (RLS · RPC · 케이스표) |
| E2E | **43** | Playwright (웹 빌드, 375×812) |

완료 조건은 아래 5개가 모두 통과하는 것입니다: `typecheck` · `lint` · `test` · `export:web` · `e2e`.

## 기술 스택

- 앱: Expo (expo-router) · React Native · TypeScript strict — iOS · Android · 웹 한 코드
- UI: react-native-reanimated · expo-haptics · lucide-react-native · Pretendard / Pretendard JP
- 오디오: expo-audio (웹은 MediaRecorder)
- 서버: Supabase — Postgres · RLS · RPC · Storage · Auth · Realtime · Edge Functions · pg_cron
- AI: Claude API (Edge Function에서만 호출, 데모는 대본 응답)
- 테스트: `node:test` (Unit · Integration) · Playwright (E2E)

## 프로젝트 구조

```
app/                  expo-router 화면 — (auth) (onboarding) (tabs: 홈 학습 교류 마이) league notifications admin suspended
src/core/             순수 규칙 + constants.ts (UI · 네트워크 없음, Unit 테스트 대상)
src/features/<영역>/   auth consent home notifications learn daily reward exchange ai league safety admin
src/ui/               tokens.ts · 공통 컴포넌트
src/i18n/             ko.json · ja.json
src/lib/              supabase · audio · time(KST) · haptics
supabase/             migrations · functions(Edge) · seed.sql
legal/                약관 · 개인정보처리방침 초안 (ko/ja)
tests/                unit · integration · cases(TS · SQL 공용 케이스표)
e2e/                  Playwright
PRD.md  DECISION.md   (루트) 원본 PRD 전사본 · 제출용 의사결정 기록
docs/                 PRD-dev-notes · SPEC · RULES · DATA_MODEL · DESIGN · DECISIONS · …
```

## 로컬 실행

```bash
npm install

# 데모(모의 서버 모드) — 빌드 후 http://localhost:8095
npm run demo

# 개발 서버
EXPO_PUBLIC_NARU_MOCK=1 npm run web
```

### 검사 (완료 조건 5개)

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint
npm run test        # node:test (Unit + Integration — 로컬 Supabase Postgres 필요: Docker + npx supabase start)
npm run export:web  # npx expo export --platform web
npm run e2e         # Playwright (모의 서버 빌드, 워커 1개)
```

### 데모 배포용 빌드

```bash
EXPO_PUBLIC_NARU_MOCK=1 npx expo export --platform web   # → dist/
echo "/* /index.html 200" > dist/_redirects              # SPA 새로고침 대응
```

`dist/` 폴더를 Netlify Drop(https://app.netlify.com/drop)에 끌어다 놓으면 배포됩니다.

## 다음 할 일

- [ ] 실서버(Supabase) 화면 연결 — 지금 화면은 모의 세상에 연결되어 있고, RPC · RLS · 테스트는 이미 있음
- [ ] 실제 소셜 로그인 (Google · Apple)
- [ ] 실제 Claude API 연결 (Edge Function은 작성됨, 키가 없으면 503)
- [ ] 앱 빌드 (EAS build · iOS · Android)

## 문서

| 문서 | 내용 |
|---|---|
| [`PRD.md`](PRD.md) | **원본 PRD 원문 전사본** (`docs/NARU.pdf` 20쪽, 작성: AX1_김동혁). 개발자가 수정하지 않음 |
| [`DECISION.md`](DECISION.md) | **제출용 의사결정 기록** — 원문의 모호 · 누락 · 충돌과 개발자 임의 결정 전부, 모두 확인 대기 |
| [`docs/PRD-dev-notes.md`](docs/PRD-dev-notes.md) | 개발자 해석 · 보완 노트 (원본 PRD가 아님) |
| [`docs/SPEC.md`](docs/SPEC.md) | 기능 62개 · 수용 기준 |
| [`docs/RULES.md`](docs/RULES.md) | 모든 숫자 · 도메인 규칙 (코드는 `src/core/constants.ts` 한 곳) |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | 상세 기술 기록(ADR-001~024). 제출용은 `DECISION.md` |
| [`docs/DATA_MODEL.md`](docs/DATA_MODEL.md) · [`docs/DESIGN.md`](docs/DESIGN.md) · [`docs/PROGRESS.md`](docs/PROGRESS.md) | 데이터 모델 · 디자인 시스템 · 진행 상황 |
