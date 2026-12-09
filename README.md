# NARU — Claude Code 개발 키트

기획서(NARU 프로젝트 문서 PRD · SPEC)를 바탕으로, Claude Code가 멈추지 않고 끝까지 개발할 수 있게 정리한 시작 폴더입니다.
기획서에 없던 값과 정책(10대 가입 · 미성년 분리 · 동의 · 로그인 · 신고 제재 · AI 표시 · 디자인 시스템)은 모두 확정해 두었습니다.

## 폴더 구조

```
naru/
├── CLAUDE.md                 ← Claude Code가 매 세션 자동으로 읽는 규칙
├── README.md                 ← 이 파일
├── .gitignore · .env.example
├── .claude/
│   ├── settings.json         ← 허용/금지 명령 (git push · 원격 DB 반영 금지)
│   ├── commands/             ← /phase /feature /verify /review /polish /status
│   └── agents/               ← rules-reviewer · safety-reviewer · design-reviewer
├── docs/
│   ├── PRD.md                ← 왜 · 누구 · 목표/비목표(+지키는 장치) · 성공 기준
│   ├── SPEC.md               ← 기능 62개(기획서 51 + 추가 11) + E2E 20개 흐름
│   ├── RULES.md              ← 모든 숫자 · 규칙 (연령 · 동의 · 로그인 · 보상 · 리그 · 신고 · AI)
│   ├── DATA_MODEL.md         ← 테이블 · RLS · RPC · Edge Functions
│   ├── DESIGN.md             ← 색 · 타이포 · 모션 · 컴포넌트 · 화면별 포인트
│   ├── DECISIONS.md          ← 설계 결정 ADR-001~014
│   ├── OPEN_QUESTIONS.md     ← 결정 기록 + 사람이 준비할 외부 준비물(EXT)
│   ├── CHECKLIST.md          ← 완성 기준 + 출시 전 수동 테스트
│   ├── PROGRESS.md           ← 진행 상황 (Claude Code가 갱신)
│   └── screens/              ← 기획서 화면 PNG (첫 실행 때 생성)
└── prompts/                  ← 단계별 프롬프트 P00 ~ P12
```

## 시작 준비
1. Node.js LTS · Git · Docker Desktop(로컬 Supabase용) 설치
2. 이 폴더를 원하는 위치에 풀고, 기획서 PDF를 `docs/NARU.pdf`로 복사
3. 터미널에서 `cd naru` → `claude`

## 실행 순서

```
(첫 실행 프롬프트)   문서 읽기 · 화면 PNG 만들기 · 점검 — 코드 없음
/phase P00   환경 세팅
/phase P01   핵심 규칙 + Unit
/phase P02   DB · RLS · RPC + Integration
/phase P03   디자인 시스템            ← 앱 인상이 여기서 결정
/phase P04   로그인 · 동의 · 가입 · 설정
/phase P05   홈
/phase P06   오늘의 한 문장           ← 핵심 경험
/phase P07   학습
/phase P08   보상 · 마이
/phase P09   교류 · AI 캐릭터
/phase P10   리그
/phase P11   안전 · 신고 · 제재 · 관리자
/phase P12   품질 · 디자인 검수 · 배포
```
단계마다: `/verify` → `/review` → 커밋 → `/clear` → 다음 단계.
화면이 마음에 안 들면 언제든 `/polish 화면이름`. 끊겼으면 `/status`.

## 사람이 준비할 것 (없어도 mock으로 진행됨)
Supabase 클라우드 프로젝트 · Google OAuth 클라이언트 · Apple Developer 계정 · Claude API 키 · 약관/개인정보처리방침 법률 검토 · 관리자 계정 · 공적 신고 창구 링크 → `docs/OPEN_QUESTIONS.md`

## 기획서 → 키트 대응표

| 기획서 | 키트 |
|---|---|
| 1 개요, 2 목표, 3 비목표, 4 대상 사용자, 7 성공 기준, 14 일정 | PRD.md |
| 5 핵심 시스템 | SPEC.md + screens/ |
| 6 화면과 디자인 | DESIGN.md |
| 8 열린 질문 | OPEN_QUESTIONS.md (모두 결정) |
| 9 기술 환경 | CLAUDE.md 2장 |
| 10 기능 요구사항 51개 | SPEC.md (+ 추가 11개 ★) |
| 11 테스트 · 12 품질 기준 | CLAUDE.md 6장, /verify |
| 13 핵심 설계 결정 | DECISIONS.md ADR-001~005 (+006~014) |
| 부록 완성 체크리스트 | CHECKLIST.md |
