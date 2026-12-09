---
description: 화면 디자인 다듬기 (예: /polish 홈)
argument-hint: 화면 이름 (홈, 오늘의 한 문장, 리그 …) — 비우면 최근 만든 화면
---

대상 화면: $ARGUMENTS

1. `docs/DESIGN.md`와 대상 화면의 `docs/screens/` 기획서 이미지를 Read로 확인.
2. Playwright로 375×812 라이트 · 다크 · 일본어 스크린샷을 `e2e/__screenshots__/polish/`에 저장.
3. `design-reviewer` 에이전트에 스크린샷 · 기획서 이미지 경로를 주고 검수 요청.
4. 🔴 · 🟡 항목을 고친다 (토큰 · 컴포넌트 수준에서 고칠 수 있으면 그쪽에서 — 다른 화면도 같이 좋아지게).
5. 다시 스크린샷 → 전/후를 나란히 보여 주고 점수 변화 보고.
