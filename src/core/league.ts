import { LEAGUE_SIZE, TIMEZONE_OFFSET_HOURS } from './constants';
import type { AccountStatus, Cohort, Country, DateString } from './types';
import { isActiveStatus, type InteractContext } from './interact';
import { kstDate, kstWeekStart } from '../lib/time';

/** 리그 주의 식별자 = 그 주 월요일(KST) 날짜 (G-03). */
export function weekOf(now: Date): DateString {
  return kstWeekStart(now);
}

/** 월요일 00:00:00 KST 정각인가 (재편성 시각). */
export function isLeagueWeekBoundary(now: Date): boolean {
  return kstDate(now) === kstWeekStart(now) && (now.getTime() + TIMEZONE_OFFSET_HOURS * 3600_000) % 86_400_000 === 0;
}

/** XP 내림차순, 동점은 같은 순위(1, 2, 2, 4). */
export function rankWithTies<T extends { xp: number }>(entries: readonly T[]): (T & { rank: number })[] {
  const sorted = [...entries].sort((a, b) => b.xp - a.xp);
  return sorted.map((e, i) => {
    const firstSame = sorted.findIndex((s) => s.xp === e.xp);
    return { ...e, rank: firstSame + 1 };
  });
}

export type LeagueParticipant = {
  id: string; cohort: Cohort; xp: number; friends: ReadonlySet<string>;
  /** 리그에 나 표시하지 않기 (G3) */
  hidden?: boolean;
  status?: AccountStatus;
};
export type League = { cohort: Cohort; memberIds: string[] };

/**
 * 30명 리그 편성(G-01): 같은 그룹 안에서, 가장 XP 높은 미배정자를 기준으로
 * 그의 (같은 그룹) 친구를 먼저 넣고 비슷한 XP 순으로 채운다.
 */
export function buildLeagues(
  participants: readonly LeagueParticipant[],
  size: number = LEAGUE_SIZE,
  ctx: InteractContext = { isBlocked: () => false },
): League[] {
  const leagues: League[] = [];
  for (const cohort of ['minor', 'adult'] as const) {
    const pool = participants
      .filter((p) => p.cohort === cohort && !p.hidden && isActiveStatus(p.status ?? 'active')).sort((a, b) => b.xp - a.xp || a.id.localeCompare(b.id));
    const unassigned = new Map(pool.map((p) => [p.id, p]));
    for (const seed of pool) {
      if (!unassigned.has(seed.id)) continue;
      unassigned.delete(seed.id);
      const members = [seed.id];
      const byCloseness = (a: LeagueParticipant, b: LeagueParticipant) =>
        Math.abs(a.xp - seed.xp) - Math.abs(b.xp - seed.xp) || a.id.localeCompare(b.id);
      const friends = [...unassigned.values()].filter((p) => (seed.friends.has(p.id) || p.friends.has(seed.id)) && !ctx.isBlocked(seed.id, p.id) && !ctx.isBlocked(p.id, seed.id)).sort(byCloseness);
      for (const f of friends) {
        if (members.length >= size) break;
        members.push(f.id);
        unassigned.delete(f.id);
      }
      for (const p of [...unassigned.values()].sort(byCloseness)) {
        if (members.length >= size) break;
        members.push(p.id);
        unassigned.delete(p.id);
      }
      leagues.push({ cohort, memberIds: members });
    }
  }
  return leagues;
}

export type CountryEntry = { country: Country; xp: number; isDemo: boolean; hidden: boolean };

/** 국가 합계: 데모와 "리그에 나 표시하지 않기"는 제외 (G-02 · G-06 · G-07). */
export function countryTotals(entries: readonly CountryEntry[]): Record<Country, number> {
  const totals: Record<Country, number> = { KR: 0, JP: 0 };
  for (const e of entries) if (!e.isDemo && !e.hidden) totals[e.country] += e.xp;
  return totals;
}
