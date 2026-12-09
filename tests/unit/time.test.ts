import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ageOn, kstDate, kstWeekStart } from '../../src/lib/time';

test('UTC 15:00 = KST 00:00 → 다음 날로 넘어간다', () => {
  assert.equal(kstDate(new Date('2026-12-08T14:59:59Z')), '2026-12-08');
  assert.equal(kstDate(new Date('2026-12-08T15:00:00Z')), '2026-12-09');
});

test('KST 자정 경계: 23:59:59는 같은 날, 00:00은 다음 날', () => {
  assert.equal(kstDate(new Date('2026-12-09T23:59:59+09:00')), '2026-12-09');
  assert.equal(kstDate(new Date('2026-12-10T00:00:00+09:00')), '2026-12-10');
});

test('일요일 23:59:59 → 월요일 00:00에 주가 바뀐다', () => {
  // 2026-12-06은 일요일, 2026-12-07은 월요일
  assert.equal(kstWeekStart(new Date('2026-12-06T23:59:59+09:00')), '2026-11-30');
  assert.equal(kstWeekStart(new Date('2026-12-07T00:00:00+09:00')), '2026-12-07');
  assert.equal(kstWeekStart(new Date('2026-12-09T12:00:00+09:00')), '2026-12-07');
});

test('만 나이: 생일 전날은 그대로, 생일 당일에 한 살 늘어난다', () => {
  assert.equal(ageOn('2012-12-10', new Date('2026-12-09T12:00:00+09:00')), 13);
  assert.equal(ageOn('2012-12-10', new Date('2026-12-10T00:00:00+09:00')), 14);
  assert.equal(ageOn('2012-12-10', new Date('2026-12-09T15:00:00Z')), 14); // UTC 15:00 = KST 12-10 00:00
});
