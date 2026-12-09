import {
  AI_DAILY_LIMIT, FREE_FRIEND_REQUESTS_PER_DAY, FREE_RECOMMENDATIONS_PER_DAY, MORE_RECOMMENDATIONS_COUNT,
  TOKEN_COST_FRIEND_REQUEST,
} from './constants';

/** 무료 10명 + 토큰으로 푼 묶음 × 5명 (X3). */
export function visibleRecommendationCount(unlockedBatches: number): number {
  return FREE_RECOMMENDATIONS_PER_DAY + unlockedBatches * MORE_RECOMMENDATIONS_COUNT;
}

/** position은 1부터. 11번째부터 가린다. */
export function isRecommendationBlurred(position: number, unlockedBatches: number): boolean {
  return position > visibleRecommendationCount(unlockedBatches);
}

/** 오늘 이미 보낸 신청 수 기준, 다음 신청의 토큰 비용 (X4). 4번째부터 5. */
export function friendRequestCost(sentToday: number): number {
  return sentToday < FREE_FRIEND_REQUESTS_PER_DAY ? 0 : TOKEN_COST_FRIEND_REQUEST;
}

/** AI 일 60건 (AI4). 캐시된 번역 재조회는 세지 않고 항상 허용. */
export function aiUsage(usedToday: number, opts: { cached: boolean }): { allowed: boolean; counts: boolean } {
  if (opts.cached) return { allowed: true, counts: false };
  return { allowed: usedToday < AI_DAILY_LIMIT, counts: true };
}
