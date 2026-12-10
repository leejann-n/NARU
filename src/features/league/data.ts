// 리그(G-01 ~ G-08) 모의 데이터. 순위 계산은 src/core/league(buildBoard · countryTotals)를 그대로 쓴다.
// 실서버는 뷰 league_board_v · country_totals_v를 RPC league_board로만 읽는다 — 서버가 최종 판정.
import { LEAGUE_SIZE, OVERALL_RANKING_SIZE } from '@/core/constants';
import { buildBoard, countryTotals, leagueDaysLeft, type Board, type BoardInput } from '@/core/league';
import { EXCHANGE_PEOPLE } from '@/features/exchange/people';
import { friendsOf } from '@/features/world/social';
import { userState } from '@/features/world/store';
import { kstDate, kstWeekStart } from '@/lib/time';

export type LeagueMode = 'week' | 'all';
export type LeagueKind = 'record' | 'learn' | 'evaluate';

export interface LeagueEntry extends BoardInput {
  nickname: string;
  country: 'kr' | 'jp';
  level: string;
  demo: boolean;
}
export interface LeagueMe {
  id: string;
  nickname: string;
  country: 'kr' | 'jp';
  level: string;
  cohort: 'minor' | 'adult';
  hidden: boolean;
}

const hash = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) % 100000;
};

const kindOf = (reason: string): LeagueKind => (reason === 'daily' ? 'record' : reason === 'pool' || reason === 'voice_eval' ? 'evaluate' : 'learn');

/** 이번 주(월요일 KST부터) 내 XP를 종류별로. */
export function myWeekXp(uid: string, now = new Date()): Record<LeagueKind, number> & { total: number } {
  const start = kstWeekStart(now);
  const out = { record: 0, learn: 0, evaluate: 0, total: 0 };
  for (const e of userState(uid).ledger ?? []) {
    if (e.currency !== 'xp' || e.amount <= 0 || kstDate(new Date(e.at)) < start) continue;
    out[kindOf(e.reason)] += e.amount;
    out.total += e.amount;
  }
  return out;
}

/** 내 리그의 다른 참가자 29명(같은 그룹 · 친구 먼저 · 나머지는 이름 순서와 무관하게 고정된 순서). 미성년 ↔ 성인은 섞이지 않는다. */
function members(me: LeagueMe, rev: number): typeof EXCHANGE_PEOPLE {
  const friends = new Set(friendsOf(me.id, rev).map((f) => f.person.id));
  const pool = EXCHANGE_PEOPLE.filter((p) => p.cohort === me.cohort);
  const order = [...pool].sort((a, b) => Number(friends.has(b.id)) - Number(friends.has(a.id)) || hash(a.id) - hash(b.id));
  return order.slice(0, LEAGUE_SIZE - 1);
}

export interface LeagueView {
  board: Board<LeagueEntry>;
  daysLeft: number;
  weekXp: Record<LeagueKind, number> & { total: number };
  /** 한국 · 일본 합계(데모 포함 — 아래 설명) */
  country: { KR: number; JP: number };
  friendCount: number;
}

export function leagueView(me: LeagueMe, mode: LeagueMode, rev: number, now = new Date()): LeagueView {
  const week = myWeekXp(me.id, now);
  const elapsed = (now.getTime() + 9 * 3600_000 - Date.parse(kstWeekStart(now))) / 86_400_000;   // 이번 주 지난 일수
  const people = members(me, rev);
  const weekKey = kstWeekStart(now);
  const others: LeagueEntry[] = people.map((p) => {
    const base = 40 + (hash(`${p.id}:${weekKey}`) % 230);
    const weekly = Math.round((base * Math.min(7, elapsed + 0.4)) / 7);
    return { id: p.id, nickname: p.nickname, country: p.country, level: p.level, demo: true, xp: mode === 'week' ? weekly : 300 + (hash(p.id) % 2600) + weekly };
  });
  const mine: LeagueEntry = {
    id: me.id, nickname: me.nickname, country: me.country, level: me.level, demo: false, hidden: me.hidden,
    xp: mode === 'week' ? week.total : userState(me.id).xp,
  };
  const board = buildBoard<LeagueEntry>([...others, mine], me.id, mode === 'all' ? OVERALL_RANKING_SIZE : LEAGUE_SIZE);
  // 국가 합계(G-06): 실서버는 데모 · 비표시를 뺀다(core countryTotals). 모의 서버는 사람이 모두 데모라 비어 보이므로
  // 데모 화면에서는 데모를 포함해 보여 주고 카드에 "데모 데이터"를 표시한다(ADR-021).
  const country = countryTotals([...others, mine].map((e) => ({ country: e.country === 'kr' ? 'KR' : 'JP', xp: e.xp, isDemo: false, hidden: !!e.hidden })));
  return { board, daysLeft: leagueDaysLeft(now), weekXp: week, country, friendCount: friendsOf(me.id, rev).length };
}
