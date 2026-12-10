import { test } from 'node:test';
import assert from 'node:assert/strict';
import { missionVisibleTo, shouldCollapseAiExamples, sortBandsForViewer, answerIdentityVisibility } from '../../src/core/answers';
import { SLANG_VERIFY_THRESHOLD } from '../../src/core/constants';
import { CATEGORIES, MISSION_SEEDS } from '../../src/features/world/missionsSeed';

// P07 시드 · 규칙 확인 (화면은 이 규칙을 그대로 쓴다).
const visible = (cohort: 'minor' | 'adult') => MISSION_SEEDS.filter((m) => missionVisibleTo({ origin: 'curated', minCohort: m.adultOnly ? 'adult' : undefined }, cohort));

test('L-02 미성년에게는 성인 지향 미션이 숨겨진다', () => {
  const adultOnly = MISSION_SEEDS.filter((m) => m.adultOnly);
  assert.ok(adultOnly.length >= 1);
  for (const m of adultOnly) assert.ok(!visible('minor').includes(m) && visible('adult').includes(m));
});

test('L-02 카테고리 10개 모두 미션이 있고, 성인에게는 전부 보인다', () => {
  assert.equal(CATEGORIES.length, 10);
  for (const c of CATEGORIES) assert.ok(MISSION_SEEDS.some((m) => m.category === c), c);
  assert.equal(visible('adult').length, MISSION_SEEDS.length);
});

test('L-03 시드: 모든 미션 · 두 언어에 자연스러운 표현 · 딱딱한 표현 · 어색한 표현 · 팁(ko · ja)이 있다', () => {
  for (const m of MISSION_SEEDS) {
    for (const lang of ['ko', 'ja'] as const) {
      const p = m.pack[lang];
      assert.ok(p.natural && p.stiff && p.awkward && p.alt && p.tip.ko && p.tip.ja, `${m.id}/${lang}`);
      assert.equal(new Set([p.natural, p.stiff, p.awkward, p.alt]).size, 4, '표현이 서로 달라야 한다');
    }
  }
});

test('L-05 연령대 순서: 내 연령대 → 공통 → 나머지, L-06 AI 예시는 원어민 3개부터 접힘 · 국기 · 이름 없음', () => {
  assert.deepEqual(sortBandsForViewer('20s'), ['20s', 'common', 'teens', '30s', '40plus']);
  assert.equal(shouldCollapseAiExamples(2), false);
  assert.equal(shouldCollapseAiExamples(3), true);
  assert.deepEqual(answerIdentityVisibility('ai_example'), { showFlag: false, showName: false, showAiBadge: true });
});

test('L-10 신조어는 원어민 3명 확인이 모이면 승격된다', () => {
  assert.equal(SLANG_VERIFY_THRESHOLD, 3);
});
