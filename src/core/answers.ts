import { AGE_BANDS, AI_EXAMPLE_COLLAPSE_NATIVE_COUNT, ANSWER_BANDS } from './constants';
import type { Cohort, DateString } from './types';
import { ageOn } from '../lib/time';

export type AgeBand = (typeof AGE_BANDS)[number];
export type AnswerBand = (typeof ANSWER_BANDS)[number];

export function ageBandOf(birthDate: DateString, now: Date): AgeBand {
  const age = ageOn(birthDate, now);
  if (age < 20) return 'teens';
  if (age < 30) return '20s';
  if (age < 40) return '30s';
  return '40plus';
}

/** 고른 연령대 → 공통 → 나머지 순서 (L1). */
export function sortBandsForViewer(viewerBand: AgeBand): AnswerBand[] {
  return [viewerBand, 'common', ...AGE_BANDS.filter((b) => b !== viewerBand)];
}

/** AI 예시는 국기 · 이름 없이 AI 배지, 원어민만 국기 · 이름 (L2, AI2). */
export function answerIdentityVisibility(source: 'native' | 'ai_example') {
  const native = source === 'native';
  return { showFlag: native, showName: native, showAiBadge: !native };
}

/** 원어민 답변이 3개 이상이면 AI 예시는 접는다 (L2). */
export function shouldCollapseAiExamples(nativeAnswerCount: number): boolean {
  return nativeAnswerCount >= AI_EXAMPLE_COLLAPSE_NATIVE_COUNT;
}

export type MissionVisibility = { origin: 'curated' | 'user_question'; minCohort?: Cohort; cohortScope?: Cohort };

/** L3(성인 지향 미션은 미성년에게 숨김) · L4(user_question은 같은 그룹에만). */
export function missionVisibleTo(mission: MissionVisibility, viewer: Cohort): boolean {
  if (mission.minCohort === 'adult' && viewer === 'minor') return false;
  if (mission.origin === 'user_question') return mission.cohortScope === viewer;
  return true;
}
