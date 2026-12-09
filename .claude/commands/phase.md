---
description: 단계 프롬프트 실행 (예: /phase P06)
argument-hint: P00 ~ P12
---

`prompts/` 폴더에서 이름이 $ARGUMENTS 로 시작하는 파일을 읽고 그 지시를 수행해.

시작 전에:
1. `docs/PROGRESS.md`에서 이전 단계가 끝났는지 확인. 안 끝났으면 무엇이 남았는지 알려 주고 멈춰.
2. 이번 단계에 필요한 외부 준비물(`docs/OPEN_QUESTIONS.md` EXT-*)이 없으면 mock · 자리로 진행할 계획을 한 줄로 말하고 계속해.
3. 할 일을 작업 목록으로 만들고 하나씩 진행해.

끝나면 `/verify` 수준 검사, UI가 있으면 design-reviewer 검수, PROGRESS.md 갱신, 이번 단계에서 새로 내린 결정(ADR) 요약, "다음 단계: /phase P??"로 마무리.
