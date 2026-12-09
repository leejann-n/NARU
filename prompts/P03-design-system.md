# P3 — 디자인 시스템 · 내비게이션 · i18n · 테마

docs/DESIGN.md 전체를 읽고, docs/screens/ 이미지 9장을 모두 Read로 직접 봐 (특히 p14-design, p09-home-league, p13-signup-settings). 목표는 **깔끔하고 세련된, 지금 잘 만든 앱의 느낌**. 이 단계 품질이 앱 전체 인상을 결정한다.

## 할 일
1. `src/ui/tokens.ts` — DESIGN.md 2~4장 그대로: 6색 · 파생(`successText` · `dangerText` · `leaguePill` 포함) · 기능색(`accept` 포함, 라이트 `success` `#269264` · `flame` `#DE540F` · `token` `#9A7C1E`, 다크는 `success` `#2BA471` · `flame` `#F2783A` · `token` `#C9A227`) · 다크, 타이포 7단계(Pretendard/Pretendard JP, tabular-nums), 4pt 간격, 모서리, 그림자, 모션 상수.
2. 글꼴 번들: Pretendard · Pretendard JP (OFL, 필요한 굵기만: 500 · 600 · 700 · 800). 웹 · 앱 동일.
3. Q-01: (글자, 배경) 토큰 쌍 전부 라이트 · 다크로 4.5:1 테스트(`successText` · `dangerText`는 paper · surface · surfaceSunken 모두). 글자 아닌 요소 5개(`success` · `danger` · `accept` 위 흰 아이콘 · `flame` · `token`)는 라이트 · 다크 각각 paper · surface · line 모든 배경에서 3:1. 리그 그라데이션은 **양 끝 색 모두** 검사(큰 점수 800 굵기 3:1, 작은 글자는 `leaguePill` 위 4.5:1). 다크 `inkMuted` 값은 테스트로 확정하고 DESIGN.md 갱신. **Unit 누적 ≥ 80.**
4. 컴포넌트 (DESIGN.md 6장 전부): 특히
   - `Button` · 카드 누름: scale 0.97 spring + 햅틱
   - `SegmentedTabs`: 미끄러지는 인디케이터
   - `AiContent` / `AiBadge`: `ai_generated`면 자동 배지 — 다른 곳에서 AI 텍스트를 직접 렌더링하지 못하게 lint 규칙 또는 타입(브랜드 타입 `AiText`)으로 강제
   - `Skeleton` · `EmptyState` · `ErrorState`
   - `GradientHeader`: 리그 전용 (lint)
   - `reduceMotion` 대응
5. 내비게이션: 하단 탭 4개(홈 · 학습 · 교류 · 마이) — 아이콘 + 라벨, 선택 시 굵게. 그룹: `(auth)`, `(onboarding)`, `(tabs)`, `league`, `notifications`, `suspended`, `admin`(웹 전용).
6. i18n: ko.json · ja.json, 타입 안전 `t()`, 키 집합 일치 Unit 테스트. 첫 실행은 기기 언어.
7. 테마 · 언어 저장(기기 저장, 다시 켜도 유지).
8. `/dev/ui` 카탈로그: 모든 컴포넌트, 라이트/다크/일본어 토글.

## 완료 기준
- 완료 명령 5개 통과.
- 카탈로그 스크린샷(라이트 · 다크 · 일본어)을 Playwright로 찍고, `design-reviewer` 에이전트로 검수 → 지적 사항 수정 후 최종 스크린샷 보여 줘.
