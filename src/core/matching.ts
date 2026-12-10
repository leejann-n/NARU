// 추천 입력 타입에는 나이 · 성별 · 외모 필드가 없다 (X2, ADR-005). 추가하지 말 것.
import { canInteract, type InteractContext } from './interact';
import type { AccountStatus, Cohort, Language } from './types';

export type MatchSeeker = {
  id: string; nativeLanguage: Language; learningLanguage: Language; cohort: Cohort; status: AccountStatus;
  interests: readonly string[];
};
export type MatchCandidate = {
  id: string; nativeLanguage: Language; learningLanguage: Language; cohort: Cohort; status: AccountStatus;
  interests: readonly string[];
  /** 최근 7일 중 활동한 날 수 */
  activeDays7d: number;
  rp: number;
  relation: 'none' | 'friend' | 'pending';
};
export type Recommendation = { id: string; commonInterests: string[]; activeDays7d: number; rp: number };

/** X1: 언어 짝 AND canInteract AND 이미 친구/대기 중 아님. */
export function filterCandidates(me: MatchSeeker, list: readonly MatchCandidate[], ctx: InteractContext): MatchCandidate[] {
  return list.filter(
    (c) =>
      c.nativeLanguage === me.learningLanguage &&
      c.learningLanguage === me.nativeLanguage &&
      c.relation === 'none' &&
      canInteract(me, c, ctx),
  );
}

/** X2: 공통 관심사 수 → 최근 7일 활동 → 상대 RP (모두 내림차순). */
export function rankCandidates(me: MatchSeeker, list: readonly MatchCandidate[], ctx: InteractContext): Recommendation[] {
  return filterCandidates(me, list, ctx)
    .map((c) => ({
      id: c.id,
      commonInterests: me.interests.filter((i) => c.interests.includes(i)),
      activeDays7d: c.activeDays7d,
      rp: c.rp,
    }))
    .sort(
      (a, b) =>
        b.commonInterests.length - a.commonInterests.length ||
        b.activeDays7d - a.activeDays7d ||
        b.rp - a.rp ||
        a.id.localeCompare(b.id),
    );
}

/** X-02 추천 이유: 공통 관심사 · 상대가 잘 아는 것 · 내가 알려줄 수 있는 것. 나이 · 성별 · 외모는 이유가 될 수 없다. */
export type RecommendationReasons = { common: string[]; theyKnow: string[]; iCanTeach: string[] };
export function recommendationReasons(
  me: { interests: readonly string[]; canTeach?: readonly string[] },
  cand: { interests: readonly string[] },
): RecommendationReasons {
  const common = me.interests.filter((i) => cand.interests.includes(i));
  return {
    common,
    // 내가 궁금한 걸 잘 알아요: 상대가 모국어로 이야기할 수 있는 관심사(내 관심사 우선)
    theyKnow: [...common, ...cand.interests.filter((i) => !common.includes(i))].slice(0, 2),
    iCanTeach: (me.canTeach?.length ? [...me.canTeach] : [...me.interests]).slice(0, 2),
  };
}
