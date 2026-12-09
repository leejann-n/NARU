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
