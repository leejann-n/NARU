---
description: 최근 변경을 규칙·안전·디자인 관점으로 독립 검토
---

마지막 검토 이후 변경(`git diff` 기준, 없으면 최근 커밋들)을 대상으로 **각각 별도 에이전트로** 검토해:

1. `rules-reviewer` — 숫자 · 규칙이 RULES.md · constants.ts와 일치, 서버 재검사 누락
2. `safety-reviewer` — 미성년 분리 · 동의 · 신고/제재 · AI 표시 · 개인정보 · 비밀값
3. UI 변경이 있으면 `design-reviewer` — 바뀐 화면 스크린샷 기준

결과를 합쳐 심각도 순(🔴 반드시 / 🟡 권장 / ⚪ 참고) 표로 보여 주고, 🔴는 바로 고친 뒤 `/verify`.
