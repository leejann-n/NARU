import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { TextProps } from '../../src/ui/Text';
import { asAi } from '../../src/ui/aiText';

// 타입 검사(npm run typecheck)가 지키는 규칙: AiText는 <Text>의 children이 될 수 없다.
// 아래 @ts-expect-error가 "불필요"가 되면(= 컴파일이 통과하면) typecheck가 실패한다.
test('AI 표시: AiText를 Text children에 직접 넣으면 타입 오류 (AiContent만 그릴 수 있다)', () => {
  // @ts-expect-error AiText는 평문이 아니다
  const children: TextProps['children'] = asAi('x', 'character');
  assert.equal(typeof children, 'object');
});
