import { test } from 'node:test';
import assert from 'node:assert/strict';
import { naruErrorCode } from '../../src/lib/supabase';

test('P02 naruErrorCode: RPC 오류 메시지에서 코드만 꺼낸다', () => {
  assert.equal(naruErrorCode({ message: 'naru:insufficient_tokens' }), 'insufficient_tokens');
  assert.equal(naruErrorCode({ message: 'ERROR: naru:cannot_interact' }), 'cannot_interact');
  assert.equal(naruErrorCode({ message: 'permission denied for function grant_reward' }), null);
  assert.equal(naruErrorCode(null), null);
});
