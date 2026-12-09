---
description: 완료 명령 5개 실행하고 결과 요약
---

순서대로 실행하고, 실패하면 원인을 고친 뒤 처음부터 다시 (최대 3회, 그래도 실패하면 보고):

```bash
npm run typecheck
npm run lint
npm run test
npm run export:web
npm run e2e
```

보고:
| 명령 | 결과 | 비고 |
테스트 개수: Unit n/90 · Integration n/4 · E2E n/20.

추가 확인:
- `git status`에 `.env`, 음성 파일(`*.m4a|*.wav|*.mp3`)이 없는지
- `src/ui/tokens.ts` 밖 hex 색 grep
- `ai_generated` 렌더링이 `<AiContent>` 밖에 없는지 grep
