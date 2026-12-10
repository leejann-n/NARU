// 모의 서버의 "세상"(ADR-020): 데모 사용자별 토큰 · XP · 연속 학습 · 알림 등. 브라우저 저장소에 남는다.
// 규칙(연속 · 보상 키)은 src/core를 그대로 쓴다. 실서버 구현은 같은 규칙을 RPC에서 판정한다.
import { countsForStreak, currentStreak, isPerfectDay, streakReward, todayProgress } from '@/core/streak';
import { isNotificationKind, validateNotificationPayload, type NotificationKind } from '@/core/notify';
import { XP, TOKEN_REWARD_STREAK_7 } from '@/core/constants';
import { addDays, kstDate, kstWeekStart } from '@/lib/time';
import { getItem, setItem } from '@/lib/storage';
import { clearClips } from './audioStore';
import { DEMO_ACCOUNTS } from './seed';
import type { SafetyData } from './safety';
import type { SocialData } from './social';

const KEY = 'naru.mock.world';

export interface Notif {
  id: string;
  kind: NotificationKind;
  params: Record<string, string>;
  createdAt: string;
  readAt: string | null;
}

export interface UserState {
  tokens: number;
  xp: number;
  rp: number;
  activeDates: string[];
  dailyDone: string[];
  missionDone: string[];
  rewarded: string[];
  notifs: Notif[];
  learn?: LearnState;
  ledger?: LedgerEntry[];
}

export interface LedgerEntry {
  id: string;
  currency: 'token' | 'xp' | 'rp';
  amount: number;
  /** 보상 키의 앞부분(daily · mission · voice_eval · streak7 …) */
  reason: string;
  at: string;
}

export interface LearnState {
  /** 완료한 미션 id → 방식 */
  done: Record<string, 'write' | 'speak'>;
  /** 직접 쓴 답변 */
  written: Record<string, string>;
  bookmarks: string[];
  slangSaved: string[];
  slangConfirmed: string[];
  /** 원어민으로서 쓴 답변 id (미션 id) */
  nativeAnswered: string[];
  thanked: string[];
  /** AI 교정에서 '추가'한 표현(P09) */
  phrases?: { id: string; text: string; note: string }[];
}

export type Scores = Record<'pronunciation' | 'intonation' | 'speed' | 'naturalness', number>;

export interface Evaluation {
  id: string;
  evaluatorId: string;
  name: string;
  country: 'kr' | 'jp';
  level: string;
  scores: Scores;
  good: string;
  improve: string;
  createdAt: string;
  helpful: boolean;
  thanked: boolean;
  /** 데모 계정이 한 평가 — 항상 "데모" 배지 (ADR-004) */
  demo: boolean;
}

export interface Recording {
  id: string;
  ownerId: string;
  source: 'daily' | 'mission';
  sentence: string;
  language: 'ko' | 'ja';
  visibility: 'evaluators_only' | 'all_learners';
  seconds: number;
  createdAt: string;
  evaluations: Evaluation[];
  /** 데모 원어민의 평가가 도착할 시각(ms) — 새로고침해도 이어진다 */
  pending: number[];
  deleted?: boolean;
  /** 음성 동의 철회 후 '비공개로 전환': 본인만 재생, 새 평가 없음 */
  ownerOnly?: boolean;
}

export interface World {
  v: 1;
  users: Record<string, UserState>;
  recordings: Recording[];
  /** 사용자별로 이미 평가한 풀 녹음 id */
  evaluated: Record<string, string[]>;
  /** 교류(P09): 추천 · 신청 · 친구 · 채팅 · AI · 질문. 처음 쓸 때 만든다. */
  social?: SocialData;
  /** 안전(P11): 신고 · 제재 · 이의 제기 · 가려진 내용 */
  safety?: SafetyData;
}

let world: World = { v: 1, users: {}, recordings: [], evaluated: {} };
let loaded: Promise<void> | null = null;
let version = 0;
const subs = new Set<() => void>();

const newId = () => `n-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
export const today = () => kstDate();

function emit() {
  version += 1;
  subs.forEach((s) => s());
}
async function persist() {
  await setItem(KEY, JSON.stringify(world));
}

export function subscribe(cb: () => void): () => void {
  subs.add(cb);
  return () => void subs.delete(cb);
}
export const getVersion = () => version;

export function loadWorld(): Promise<void> {
  loaded ??= (async () => {
    try {
      const raw = await getItem(KEY);
      if (raw) world = JSON.parse(raw) as World;
    } catch {
      world = { v: 1, users: {}, recordings: [], evaluated: {} };
    }
    world.recordings ??= [];
    world.evaluated ??= {};
    emit();
  })();
  return loaded;
}

/** 데모 초기화: 세상을 비운다(다음 접근 때 시드로 다시 채운다). */
export async function resetWorld(): Promise<void> {
  world = { v: 1, users: {}, recordings: [], evaluated: {} };
  void clearClips();
  loaded = Promise.resolve();
  await persist();
  emit();
}

function seedFor(uid: string): UserState {
  const t = today();
  const demo = DEMO_ACCOUNTS.find((a) => a.id === uid);
  if (!demo) {
    // 새로 가입한 사람: 가입 보너스 10토큰.
    return { tokens: 10, xp: 0, rp: 0, activeDates: [], dailyDone: [], missionDone: [], rewarded: [], notifs: [], ledger: [{ id: newId(), currency: 'token', amount: 10, reason: 'signup', at: new Date().toISOString() }] };
  }
  const base = demo.admin ? 40 : 30;
  const mk = (kind: NotificationKind, params: Record<string, string>, hoursAgo: number, read: boolean): Notif => {
    const at = new Date(Date.now() - hoursAgo * 3600_000).toISOString();
    return { id: newId(), kind, params, createdAt: at, readAt: read ? at : null };
  };
  return {
    tokens: base,
    xp: 120,
    rp: 12,
    activeDates: [addDays(t, -3), addDays(t, -2), addDays(t, -1)],
    dailyDone: [addDays(t, -3), addDays(t, -2), addDays(t, -1)],
    missionDone: [addDays(t, -2)],
    rewarded: [],
    ledger: [
      ...[0, 1, 2, 3].map((i) => ({ id: newId(), currency: 'token' as const, amount: 5, reason: 'pool', at: new Date(Date.now() - (i + 1) * 86_400_000).toISOString() })),
      { id: newId(), currency: 'token', amount: 10, reason: 'signup', at: new Date(Date.now() - 5 * 86_400_000).toISOString() },
      ...[0, 1, 2].map((i) => ({ id: newId(), currency: 'xp' as const, amount: 10, reason: 'daily', at: new Date(Date.now() - (i + 1) * 86_400_000).toISOString() })),
      { id: newId(), currency: 'rp', amount: 12, reason: 'thanked', at: new Date(Date.now() - 2 * 86_400_000).toISOString() },
    ],
    notifs: demo.cohort === 'minor'
      ? [mk('evaluation_received', { name: '예나' }, 5, false), mk('thanked', { name: 'りく' }, 30, true)]
      : [mk('evaluation_received', { name: demo.native === 'ko' ? 'さくら' : '하루' }, 3, false), mk('thanked', { name: demo.native === 'ko' ? 'ゆうと' : '민지' }, 26, true)],
  };
}

/** 사용자 상태를 가져온다(없으면 만든다). 읽기 전용으로 쓰고, 바꿀 땐 아래 액션만 쓴다. */
export function userState(uid: string): UserState {
  let u = world.users[uid];
  if (!u) {
    u = seedFor(uid);
    world.users[uid] = u;
    void persist();
  }
  return u;
}

export function mutate(uid: string, fn: (u: UserState) => void): void {
  fn(userState(uid));
  void persist();
  emit();
}

// ── 알림 (H-03) ──────────────────────────────────────────
export function notify(uid: string, kind: NotificationKind, params: Record<string, string> = {}): void {
  if (!isNotificationKind(kind)) throw new Error('naru:invalid_notification_kind');
  const ok = validateNotificationPayload(params);
  if (!ok.ok) throw new Error('naru:notification_payload_forbidden');   // N4: 비공개 값은 알림에 넣지 않는다
  mutate(uid, (u) => void u.notifs.unshift({ id: newId(), kind, params, createdAt: new Date().toISOString(), readAt: null }));
}

/** rev는 다시 읽게 하려는 표시일 뿐이다(useWorld). */
export function listNotifications(uid: string, rev = 0): Notif[] {
  void rev;
  return [...userState(uid).notifs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function markRead(uid: string, ids?: string[]): void {
  mutate(uid, (u) => {
    const now = new Date().toISOString();
    for (const n of u.notifs) if (!n.readAt && (!ids || ids.includes(n.id))) n.readAt = now;
  });
}

// ── 보상 · 연속 학습 (H-01 · H-02) ──────────────────────
export function grant(uid: string, key: string, r: { tokens?: number; xp?: number; rp?: number }): boolean {
  const u = userState(uid);
  if (u.rewarded.includes(key)) return false;   // 같은 대상은 한 번만 (R1)
  mutate(uid, (s) => {
    s.rewarded.push(key);
    s.tokens += r.tokens ?? 0;
    s.xp += r.xp ?? 0;
    s.rp += r.rp ?? 0;
    const reason = key.split(':')[0]!;
    const at = new Date().toISOString();
    s.ledger ??= [];
    for (const [currency, amount] of [['token', r.tokens], ['xp', r.xp], ['rp', r.rp]] as const) {
      if (amount) s.ledger.unshift({ id: newId(), currency, amount, reason, at });
    }
  });
  return true;
}

function markActive(uid: string): void {
  const t = today();
  mutate(uid, (u) => {
    if (!u.activeDates.includes(t)) u.activeDates.push(t);
  });
  const r = streakReward(userState(uid).activeDates, t);
  if (r) grant(uid, r.targetId, { tokens: TOKEN_REWARD_STREAK_7, xp: XP.streak_7 });
}

export function completeDaily(uid: string): void {
  const t = today();
  if (userState(uid).dailyDone.includes(t)) return;
  mutate(uid, (u) => void u.dailyDone.push(t));
  grant(uid, `daily:${t}`, { xp: XP.daily_recording });
  markActive(uid);
}

export function completeMission(uid: string, spoken = false): void {
  const t = today();
  if (userState(uid).missionDone.includes(t)) return;
  mutate(uid, (u) => void u.missionDone.push(t));
  grant(uid, `mission:${t}`, { xp: XP.mission_complete + (spoken ? XP.mission_spoken_bonus : 0) });
  markActive(uid);
}

export interface HomeSummary {
  tokens: number;
  streakDays: number;
  week: ('none' | 'today' | 'done')[];
  todayIndex: number;
  dailyDone: boolean;
  missionDone: boolean;
  done: number;
  total: number;
  firstDone: boolean;
  perfect: boolean;
  unread: number;
}

export function homeSummary(uid: string, rev = 0): HomeSummary {
  void rev;
  const u = userState(uid);
  const t = today();
  const tasks = { dailyDone: u.dailyDone.includes(t), missionDone: u.missionDone.includes(t) };
  const start = kstWeekStart();
  const todayIndex = Math.round((Date.parse(t) - Date.parse(start)) / 86_400_000);
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(start, i);
    return d === t && !u.activeDates.includes(t) ? ('today' as const) : u.activeDates.includes(d) ? ('done' as const) : ('none' as const);
  });
  const p = todayProgress(tasks);
  return {
    tokens: u.tokens,
    streakDays: currentStreak(u.activeDates, t).days,
    week,
    todayIndex,
    dailyDone: tasks.dailyDone,
    missionDone: tasks.missionDone,
    done: p.done,
    total: p.total,
    firstDone: countsForStreak(tasks),
    perfect: isPerfectDay(tasks),
    unread: u.notifs.filter((n) => !n.readAt).length,
  };
}

// ── 녹음 · 평가 (D-01 ~ D-05) 저장소 접근 ────────────────
export const getWorld = (): World => world;
/** 화면을 다시 그리게 하지 않고 저장만(읽기 중 처음 만드는 시드용). */
export function persistQuiet(): void {
  void persist();
}
export function touchWorld(): void {
  void persist();
  emit();
}

// 개발 · E2E: 브라우저 콘솔에서 상태를 만들 수 있게 노출(모의 서버 빌드에서만 이 파일이 들어간다).
if (process.env.EXPO_PUBLIC_NARU_MOCK === '1') (globalThis as { __naruWorld?: unknown }).__naruWorld = { completeDaily, completeMission, notify, markRead, homeSummary, listNotifications, userState };

export function learnState(uid: string): LearnState {
  const u = userState(uid);
  u.learn ??= { done: {}, written: {}, bookmarks: [], slangSaved: [], slangConfirmed: [], nativeAnswered: [], thanked: [] };
  return u.learn;
}
export function mutateLearn(uid: string, fn: (l: LearnState) => void): void {
  mutate(uid, () => fn(learnState(uid)));
}
