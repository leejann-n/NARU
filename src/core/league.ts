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
  id: string; cohort: Cohort;
  /** 지난주 XP — 남는 자리를 채울 때 비슷한 사람끼리 모으는 기준 */
  xp: number;
  friends: ReadonlySet<string>;
  /** 리그에 나 표시하지 않기 (G3) */
  hidden?: boolean;
  status?: AccountStatus;
};
export type League = { cohort: Cohort; memberIds: string[] };

class UnionFind {
  private parent = new Map<string, string>();
  find(x: string): string {
    if (!this.parent.has(x)) this.parent.set(x, x);
    let r = x;
    while (this.parent.get(r) !== r) r = this.parent.get(r)!;
    this.parent.set(x, r); // 경로 압축(한 단계)
    return r;
  }
  union(a: string, b: string): void {
    const [ra, rb] = [this.find(a), this.find(b)];
    if (ra !== rb) this.parent.set(ra, rb);
  }
}

/**
 * 30명 리그 편성(G-01), 같은 그룹 안에서:
 * 1. 친구 관계(차단 제외)로 이어진 사람들을 union-find로 묶음(bundle)으로 만든다.
 * 2. 묶음은 한 리그에 같이 넣는다. 정원을 넘는 묶음, 또는 안에 차단 관계가 낀 묶음은
 *    친구 수가 많은 사람(허브)부터 친구를 따라가며 정원 안의 덩어리로 나눈다(덩어리 안에 차단 쌍 없음).
 * 3. 가장 큰 묶음부터 리그를 열고, 남는 자리는 평균 XP가 비슷한 묶음(한 명짜리 포함)으로 채운다.
 *    차단 관계가 있는 사람과는 같은 리그에 넣지 않는다.
 */
export function buildLeagues(
  participants: readonly LeagueParticipant[],
  size: number = LEAGUE_SIZE,
  ctx: InteractContext = { isBlocked: () => false },
): League[] {
  const blocked = (a: string, b: string) => ctx.isBlocked(a, b) || ctx.isBlocked(b, a);
  const leagues: League[] = [];
  for (const cohort of ['minor', 'adult'] as const) {
    const pool = participants
      .filter((p) => p.cohort === cohort && !p.hidden && isActiveStatus(p.status ?? 'active'))
      .sort((a, b) => a.id.localeCompare(b.id));
    const byId = new Map(pool.map((p) => [p.id, p]));

    // 친구 간선 (한쪽만 친구로 적혀 있어도 간선, 차단 쌍은 제외)
    const adj = new Map<string, Set<string>>(pool.map((p) => [p.id, new Set<string>()]));
    const uf = new UnionFind();
    for (const p of pool) {
      for (const f of p.friends) {
        if (!byId.has(f) || f === p.id || blocked(p.id, f)) continue;
        adj.get(p.id)!.add(f);
        adj.get(f)!.add(p.id);
        uf.union(p.id, f);
      }
    }
    const components = new Map<string, string[]>();
    for (const p of pool) {
      const root = uf.find(p.id);
      components.set(root, [...(components.get(root) ?? []), p.id]);
    }

    // 묶음 만들기: 허브(친구 수 최다)부터 친구를 따라가며 정원 안의 덩어리로 자른다
    const bundles: string[][] = [];
    for (const comp of components.values()) {
      const remaining = new Set(comp);
      while (remaining.size > 0) {
        const degree = (id: string) => [...adj.get(id)!].filter((f) => remaining.has(f)).length;
        const hub = [...remaining].sort((a, b) => degree(b) - degree(a) || a.localeCompare(b))[0]!;
        const chunk = [hub];
        remaining.delete(hub);
        for (let i = 0; i < chunk.length && chunk.length < size; i++) {
          const next = [...adj.get(chunk[i]!)!]
            .filter((f) => remaining.has(f))
            .sort((a, b) => degree(b) - degree(a) || a.localeCompare(b));
          for (const f of next) {
            if (chunk.length >= size) break;
            if (chunk.some((m) => blocked(m, f))) continue; // 차단 관계는 같은 덩어리에 못 들어감
            chunk.push(f);
            remaining.delete(f);
          }
        }
        bundles.push(chunk);
      }
    }

    const meanXp = (ids: readonly string[]) => ids.reduce((s, id) => s + byId.get(id)!.xp, 0) / ids.length;
    const open = new Set(bundles);
    const seedOrder = (a: string[], b: string[]) => b.length - a.length || meanXp(b) - meanXp(a) || a[0]!.localeCompare(b[0]!);
    while (open.size > 0) {
      const seed = [...open].sort(seedOrder)[0]!;
      open.delete(seed);
      const members = [...seed];
      for (;;) {
        const room = size - members.length;
        if (room <= 0) break;
        const target = meanXp(members);
        const fits = [...open].filter((b) => b.length <= room && !b.some((x) => members.some((m) => blocked(x, m))));
        if (fits.length === 0) break;
        fits.sort((a, b) => Math.abs(meanXp(a) - target) - Math.abs(meanXp(b) - target) || b.length - a.length || a[0]!.localeCompare(b[0]!));
        const pick = fits[0]!;
        open.delete(pick);
        members.push(...pick);
      }
      members.sort((a, b) => byId.get(b)!.xp - byId.get(a)!.xp || a.localeCompare(b));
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

/** 다음 월요일 00:00(KST)까지 남은 일수. 월요일 0시 7, 일요일 밤 1 (G-03). */
export function leagueDaysLeft(now: Date): number {
  const start = kstWeekStart(now);
  const elapsed = (now.getTime() + TIMEZONE_OFFSET_HOURS * 3600_000 - Date.parse(start)) / 86_400_000;
  return 7 - Math.floor(elapsed);
}

export type BoardInput = { id: string; xp: number; hidden?: boolean };
export type BoardRow<T extends BoardInput> = T & { rank: number; isMe: boolean; onlyMe: boolean };
export type Board<T extends BoardInput> = {
  rows: BoardRow<T>[];
  /** 내 행(상위 N 밖이어도 돌려 준다). 비표시면 onlyMe — 본인 화면에만 "나만 보임". */
  me: BoardRow<T> | null;
  gapToFirst: number;
};

/**
 * 리그 보드(G-01 · G-04 · G-05 · G-07): 비표시는 남에게 숨기고 본인에게만 "나만 보임",
 * XP 내림차순 · 동점 같은 순위, 상위 limit명만.
 */
export function buildBoard<T extends BoardInput>(entries: readonly T[], viewerId: string, limit: number = Infinity): Board<T> {
  const visible = entries.filter((e) => !e.hidden || e.id === viewerId);
  const ranked = rankWithTies(visible).map((e) => ({ ...e, isMe: e.id === viewerId, onlyMe: e.id === viewerId && !!e.hidden }));
  const me = ranked.find((r) => r.isMe) ?? null;
  const top = ranked[0]?.xp ?? 0;
  return { rows: ranked.slice(0, limit), me, gapToFirst: me ? Math.max(0, top - me.xp) : 0 };
}
