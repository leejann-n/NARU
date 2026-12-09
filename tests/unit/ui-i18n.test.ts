import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dictionariesForTest, pickLocale, translate } from '../../src/i18n';
import { AI_KINDS, aiLabelKey, aiTextOf, asAi, fromServerText, isAiText } from '../../src/ui/aiText';

const ko = dictionariesForTest.ko;
const ja = dictionariesForTest.ja;
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

test('i18n: ko · ja 키 집합이 같다', () => {
  assert.deepEqual(Object.keys(ja).sort(), Object.keys(ko).sort());
});

test('i18n: 모든 키가 비어 있지 않고, {자리표시}가 ko · ja에서 같다', () => {
  for (const key of Object.keys(ko) as (keyof typeof ko)[]) {
    assert.ok(ko[key].trim().length > 0, `ko ${key}`);
    assert.ok(ja[key].trim().length > 0, `ja ${key}`);
    assert.equal(placeholders(ja[key]), placeholders(ko[key]), key);
  }
});

test('i18n: 자리표시 치환 · 없는 값은 그대로 둔다', () => {
  assert.equal(translate('ko', 'score.point', { n: 5 }), '5점');
  assert.equal(translate('ja', 'score.point', { n: 5 }), '5点');
  assert.equal(translate('ko', 'score.point'), '{n}점');
});

test('i18n: 첫 실행은 기기 언어 — 일본어면 ja, 그 외는 ko', () => {
  assert.equal(pickLocale('ja'), 'ja');
  assert.equal(pickLocale('ja-JP'), 'ja');
  assert.equal(pickLocale('ko'), 'ko');
  assert.equal(pickLocale('en'), 'ko');
  assert.equal(pickLocale(null), 'ko');
});

test('i18n: AI 종류 5개 모두 라벨 키가 있다 (ko · ja)', () => {
  assert.equal(AI_KINDS.length, 5);
  for (const kind of AI_KINDS) {
    assert.ok(aiLabelKey(kind) in ko, kind);
    assert.ok(aiLabelKey(kind) in ja, kind);
  }
});

test('AI 표시: asAi는 문자열이 아닌 불투명 객체 — 평문처럼 쓸 수 없다', () => {
  const v = asAi('안녕', 'character');
  assert.equal(typeof v, 'object');
  assert.equal(isAiText(v), true);
  assert.equal(isAiText('안녕'), false);
  assert.equal(aiTextOf(v), '안녕');
  assert.ok(!String(v).includes('안녕'), '문자열 변환으로 내용이 새지 않는다');
  assert.throws(() => {
    'use strict';
    (v as unknown as { kind: string }).kind = 'example';
  });
});

test('AI 표시: 서버 행의 ai_generated가 참이면 AiText, 아니면 평문', () => {
  const ai = fromServerText({ text: '예시', ai_generated: true, ai_kind: 'example' });
  assert.equal(isAiText(ai), true);
  assert.equal((ai as { kind: string }).kind, 'example');
  assert.equal(fromServerText({ text: '사람 글', ai_generated: false }), '사람 글');
  assert.equal(isAiText(fromServerText({ text: 'x', ai_generated: true })), true);
});
