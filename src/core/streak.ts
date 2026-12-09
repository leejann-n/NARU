import { STREAK_REWARD_INTERVAL_DAYS } from './constants';
import { streak7TargetId } from './reward';
import type { DateString } from './types';
import { addDays } from '../lib/time';

export type TodayTasks = { dailyDone: boolean; missionDone: boolean };

export function todayProgress(t: TodayTasks): { done: number; total: number } {
  return { done: Number(t.dailyDone) + Number(t.missionDone), total: 2 };
}

/** 1개 이상 완료하면 연속 인정 (H2). */
export const countsForStreak = (t: TodayTasks): boolean => todayProgress(t).done >= 1;
/** 2개 모두 완료 = 완벽한 하루. */
export const isPerfectDay = (t: TodayTasks): boolean => todayProgress(t).done === 2;

/**
 * 연속 일수. activeDates = 1개 이상 완료한 KST 날짜들.
 * 오늘 아직 안 했어도 어제까지 이어졌으면 유지, 어제도 비어 있으면 0 (H3).
 */
export function currentStreak(activeDates: readonly DateString[], today: DateString): { days: number; startDate: DateString | null } {
  const set = new Set(activeDates);
  let cursor = set.has(today) ? today : addDays(today, -1);
  if (!set.has(cursor)) return { days: 0, startDate: null };
  let days = 0;
  while (set.has(cursor)) {
    days += 1;
    cursor = addDays(cursor, -1);
  }
  return { days, startDate: addDays(cursor, 1) };
}

/** 오늘 달성한 연속이 7의 배수일 때만 보상(토큰 +10 · XP +30 공통 키). 오늘 한 게 없으면 없음. */
export function streakReward(
  activeDates: readonly DateString[],
  today: DateString,
): { n: number; targetId: string } | null {
  if (!activeDates.includes(today)) return null;
  const { days, startDate } = currentStreak(activeDates, today);
  const targetId = startDate ? streak7TargetId(startDate, days) : null;
  return targetId ? { n: days / STREAK_REWARD_INTERVAL_DAYS, targetId } : null;
}
