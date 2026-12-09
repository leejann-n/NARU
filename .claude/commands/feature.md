---
description: 기능 ID 하나만 구현 (예: /feature X-03)
argument-hint: 기능 ID (H-01, A-06, S-09, ...)
---

기능 $ARGUMENTS 하나만 구현해.

1. `docs/SPEC.md`에서 $ARGUMENTS 행, 관련 `docs/RULES.md` 규칙, `docs/DESIGN.md`, `docs/screens/` 이미지를 확인.
2. 수용 기준을 테스트로 먼저 (확인 열 U → Unit, E → E2E, I → Integration). 테스트 이름에 $ARGUMENTS.
3. 실패 확인 → 구현 → 통과. 서버 규칙이 걸리면 RPC/RLS도.
4. UI가 있으면 스크린샷 확인 후 다듬기.
5. `/verify` 수준 검사 → `docs/PROGRESS.md` 체크 + 로그.
6. 커밋: `feat($ARGUMENTS): <요약>`

문서에 없는 세부 사항은 CLAUDE.md 5장 기준으로 결정하고 DECISIONS.md에 남겨.
