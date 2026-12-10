// 교류(X-01 ~ X-09) 모의 세상. 규칙 판정은 src/core(matching · limits · exchange · chatSafety)를 그대로 쓴다.
// 실서버의 RPC(get_recommendations · send_friend_request · respond_friend_request · send_message · ask_natives)와 같은 규칙이고,
// 서버가 최종 판정이다 — 여기는 데모 화면용.
import {
  FREE_FRIEND_REQUESTS_PER_DAY, FRIEND_REQUEST_EXPIRE_DAYS, MORE_RECOMMENDATIONS_COUNT,
  TOKEN_COST_FRIEND_REQUEST, TOKEN_COST_MORE_RECOMMENDATIONS, TOKEN_REWARD_NATIVE_ANSWER, XP,
} from '@/core/constants';
import { chatSafetyDecision } from '@/core/chatSafety';
import { chatState, isRequestExpired, judgeAiCall, pairKey, type ChatState } from '@/core/exchange';
import { friendRequestCost, isRecommendationBlurred, visibleRecommendationCount } from '@/core/limits';
import { rankCandidates, recommendationReasons, type MatchCandidate, type MatchSeeker, type RecommendationReasons } from '@/core/matching';
import type { Cohort, Language } from '@/core/types';
import { EXCHANGE_PEOPLE, personById } from '@/features/exchange/people';
import { scriptedProvider, type AiCorrection, type AiProvider } from '@/features/ai/provider';
import { kstDate } from '@/lib/time';
import { AI_CHARACTERS, type SeedAiCharacter, type SeedPerson } from './seed';
import { getWorld, grant, notify, persistQuiet, touchWorld, userState } from './store';

// ── 타입 ─────────────────────────────────────────────────
export interface FriendRequest {
  id: string;
  from: string;
  to: string;
  status: 'pending' | 'accepted' | 'rejected' | 'expired';
  paid: boolean;
  createdAt: string;
  /** 데모 상대가 반응할 시각(ms) */
  due?: number;
}
export interface ChatMessage {
  id: string;
  key: string;
  from: string;
  body: string;
  at: string;
  /** 해석 보기로 만든 번역(캐시). 한 번 만들면 다시 볼 때 AI 사용량에 세지 않는다(AI4). */
  translation?: string;
  /** 데모 친구가 미리 준비한 번역(해석 보기를 눌러야 보인다) */
  seedTranslation?: string;
}
export interface AiMessage {
  id: string;
  role: 'user' | 'ai';
  text: string;
  translation?: string;
  correction?: AiCorrection;
  correctionSaved?: boolean;
  at: string;
}
export interface UserQuestion {
  id: string;
  ownerId: string;
  text: string;
  language: Language;
  cohort: Cohort;
  createdAt: string;
  answers: { id: string; authorId: string; text: string; demo: boolean; at: string }[];
  /** 데모 원어민이 답하는 시각 */
  due?: number;
}
export interface UserView {
  date: string;
  order: string[];
  pos: number;
  batches: number;
}
export interface SocialData {
  requests: FriendRequest[];
  friends: { a: string; b: string; since: string }[];
  messages: ChatMessage[];
  blocks: [string, string][];
  views: Record<string, UserView>;
  /** 친구가 된 직후 띄울 "매칭" 모달 대기열 */
  matches: Record<string, string[]>;
  pendingReplies: { key: string; from: string; to: string; due: number }[];
  ai: Record<string, { date: string; used: number; intro: string[]; logs: Record<string, AiMessage[]> }>;
  questions: UserQuestion[];
  seeded: string[];
}

export interface Me {
  id: string;
  nickname?: string;
  native: Language;
  learning: Language;
  cohort: Cohort;
  interests: readonly string[];
  canTeach?: readonly string[];
}

const newId = () => `x-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
export function social(): SocialData {
  const w = getWorld();
  w.social ??= { requests: [], friends: [], messages: [], blocks: [], views: {}, matches: {}, pendingReplies: [], ai: {}, questions: [], seeded: [] };
  return w.social;
}
const save = () => touchWorld();
const learningOf = (native: Language): Language => (native === 'ko' ? 'ja' : 'ko');

/** 데모 상대의 반응 시간(ms). E2E는 빠르게 돌리려고 줄일 수 있다. */
export const demoDelay = { friendAccept: 4000, chatReply: 2200, answer: 6000 };

// ── 차단 ─────────────────────────────────────────────────
const ctxFor = (s: SocialData) => ({ isBlocked: (x: string, y: string) => s.blocks.some(([a, b]) => a === x && b === y) });

export function blockUser(uid: string, other: string): void {
  const s = social();
  if (!s.blocks.some(([a, b]) => a === uid && b === other)) s.blocks.push([uid, other]);
  for (const r of s.requests) if (r.status === 'pending' && ((r.from === uid && r.to === other) || (r.from === other && r.to === uid))) r.status = 'rejected';
  save();
}
export const isBlockedPair = (a: string, b: string) => social().blocks.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

// ── 처음 한 번: 데모 시드(받은 신청 1건 · 이미 친구 1명) ───────────
function relationOf(s: SocialData, uid: string, other: string): MatchCandidate['relation'] {
  if (s.friends.some((f) => pairKey(f.a, f.b) === pairKey(uid, other))) return 'friend';
  if (s.requests.some((r) => r.status === 'pending' && ((r.from === uid && r.to === other) || (r.from === other && r.to === uid)))) return 'pending';
  return 'none';
}

function ensureSeeded(me: Me): void {
  const s = social();
  if (s.seeded.includes(me.id)) return;
  s.seeded.push(me.id);
  const pool = EXCHANGE_PEOPLE.filter((p) => p.cohort === me.cohort && p.native !== me.native);
  const byRp = [...pool].sort((a, b) => b.rp - a.rp);
  const friend = byRp.find((p) => p.id.startsWith('x-'));
  const incoming = byRp.find((p) => p.id !== friend?.id);
  const hoursAgo = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();
  if (friend) {
    s.friends.push({ a: me.id, b: friend.id, since: hoursAgo(30) });
    const hello = friend.native === 'ja' ? { body: 'こんにちは！韓国語、がんばって勉強してるよ。', tr: '안녕하세요! 한국어 열심히 공부하고 있어요.' } : { body: '안녕하세요! 일본어 공부 열심히 하고 있어요.', tr: 'こんにちは！日本語を一生懸命勉強しています。' };
    s.messages.push({ id: newId(), key: pairKey(me.id, friend.id), from: friend.id, body: hello.body, at: hoursAgo(29), seedTranslation: hello.tr });
  }
  if (incoming) s.requests.push({ id: newId(), from: incoming.id, to: me.id, status: 'pending', paid: false, createdAt: hoursAgo(2) });
  persistQuiet();   // 읽는 도중 처음 만드는 시드라 다시 그리기를 일으키지 않는다
}

// ── X-01 ~ X-04 추천 · 신청 ──────────────────────────────
export interface RecCard {
  person: SeedPerson;
  reasons: RecommendationReasons;
  position: number;
  blurred: boolean;
}
export interface RecState {
  total: number;
  /** 지금 보이는 카드(없으면 null) */
  current: RecCard | null;
  /** 이번에 볼 수 있는 인원 수(10 + 5 × 묶음) */
  visible: number;
  /** 지금까지 넘기거나 신청한 수 + 1 */
  shown: number;
  state: 'card' | 'locked' | 'empty';
  /** 오늘 무료 신청 남은 횟수 */
  freeLeft: number;
  /** 다음 신청 비용 */
  requestCost: number;
  tokens: number;
  batches: number;
}

function candidatesFor(me: Me, s: SocialData): MatchCandidate[] {
  return EXCHANGE_PEOPLE.filter((p) => p.cohort === me.cohort).map((p, i) => ({
    id: p.id, nativeLanguage: p.native, learningLanguage: learningOf(p.native), cohort: p.cohort, status: 'active' as const,
    interests: p.interests, activeDays7d: 2 + ((i * 3) % 6), rp: p.rp, relation: relationOf(s, me.id, p.id),
  }));
}

function viewOf(me: Me, s: SocialData): UserView {
  let v = s.views[me.id];
  if (!v || v.date !== kstDate()) {
    const seeker: MatchSeeker = { id: me.id, nativeLanguage: me.native, learningLanguage: me.learning, cohort: me.cohort, status: 'active', interests: me.interests };
    const ranked = rankCandidates(seeker, candidatesFor(me, s), ctxFor(s));
    v = { date: kstDate(), order: ranked.map((r) => r.id), pos: 0, batches: 0 };
    s.views[me.id] = v;
    persistQuiet();
  }
  return v;
}

export function sentToday(uid: string): number {
  const today = kstDate();
  return social().requests.filter((r) => r.from === uid && kstDate(new Date(r.createdAt)) === today).length;
}

export function recommendationState(me: Me, rev = 0): RecState {
  void rev;
  ensureSeeded(me);
  const s = social();
  const v = viewOf(me, s);
  const visible = visibleRecommendationCount(v.batches);
  const sent = sentToday(me.id);
  const base = {
    total: v.order.length, visible, shown: Math.min(v.pos + 1, visible), freeLeft: Math.max(0, FREE_FRIEND_REQUESTS_PER_DAY - sent),
    requestCost: friendRequestCost(sent), tokens: userState(me.id).tokens, batches: v.batches,
  };
  // 다음 후보(이미 친구/대기/차단된 사람은 건너뛴다)
  while (v.pos < v.order.length && (relationOf(s, me.id, v.order[v.pos]!) !== 'none' || isBlockedPair(me.id, v.order[v.pos]!))) v.pos += 1;
  if (v.pos >= v.order.length) return { ...base, current: null, state: 'empty' };
  const position = v.pos + 1;
  if (isRecommendationBlurred(position, v.batches)) return { ...base, current: null, state: 'locked' };
  const person = personById(v.order[v.pos]!)!;
  return { ...base, current: { person, position, blurred: false, reasons: recommendationReasons({ interests: me.interests, canTeach: me.canTeach }, person) }, state: 'card' };
}

export function skipRecommendation(me: Me): void {
  const v = viewOf(me, social());
  v.pos += 1;
  save();
}

/** X-03: 토큰 5개로 5명 더 보기. 잔액이 모자라면 아무것도 바뀌지 않는다. */
export function unlockMore(me: Me): 'ok' | 'insufficient' | 'not_needed' {
  const s = social();
  const v = viewOf(me, s);
  if (!isRecommendationBlurred(Math.min(v.pos + 1, v.order.length), v.batches)) return 'not_needed';
  if (userState(me.id).tokens < TOKEN_COST_MORE_RECOMMENDATIONS) return 'insufficient';
  grant(me.id, `unlock:${me.id}:${v.date}:${v.batches + 1}`, { tokens: -TOKEN_COST_MORE_RECOMMENDATIONS });
  v.batches += 1;
  void MORE_RECOMMENDATIONS_COUNT;
  save();
  return 'ok';
}

/** X-04: 4번째 신청부터 토큰 5개. 잔액이 모자라면 신청도 만들어지지 않는다(원자적). */
export function sendRequest(me: Me, toId: string): { ok: true; cost: number } | { ok: false; reason: 'insufficient' | 'cannot_interact' | 'already' } {
  ensureSeeded(me);
  const s = social();
  const to = personById(toId);
  if (!to || to.cohort !== me.cohort || isBlockedPair(me.id, toId)) return { ok: false, reason: 'cannot_interact' };
  if (relationOf(s, me.id, toId) !== 'none') return { ok: false, reason: 'already' };
  const cost = friendRequestCost(sentToday(me.id));
  if (cost > 0 && userState(me.id).tokens < cost) return { ok: false, reason: 'insufficient' };
  const id = newId();
  s.requests.push({ id, from: me.id, to: toId, status: 'pending', paid: cost > 0, createdAt: new Date().toISOString(), due: Date.now() + demoDelay.friendAccept });
  if (cost > 0) grant(me.id, `friend-request:${id}`, { tokens: -TOKEN_COST_FRIEND_REQUEST });
  const v = s.views[me.id];
  if (v && v.order[v.pos] === toId) v.pos += 1;
  save();
  return { ok: true, cost };
}

// ── X-05 받은 신청 · 수락 → 친구 ─────────────────────────
export function incomingRequests(uid: string, rev = 0): { req: FriendRequest; person: SeedPerson }[] {
  void rev;
  const s = social();
  return s.requests
    .filter((r) => r.to === uid && r.status === 'pending' && !isBlockedPair(uid, r.from))
    .map((req) => ({ req, person: personById(req.from)! }))
    .filter((x) => x.person);
}

function befriend(a: string, b: string, notifyUid?: string): void {
  const s = social();
  if (!s.friends.some((f) => pairKey(f.a, f.b) === pairKey(a, b))) s.friends.push({ a, b, since: new Date().toISOString() });
  const who = notifyUid === a ? b : a;
  (s.matches[notifyUid ?? a] ??= []).push(who);
}

export function respondRequest(uid: string, reqId: string, accept: boolean): { ok: boolean; friendId?: string } {
  const s = social();
  const r = s.requests.find((x) => x.id === reqId && x.to === uid && x.status === 'pending');
  if (!r) return { ok: false };
  if (isRequestExpired(r.createdAt, Date.now(), FRIEND_REQUEST_EXPIRE_DAYS)) {
    r.status = 'expired';
    save();
    return { ok: false };
  }
  r.status = accept ? 'accepted' : 'rejected';
  if (accept) befriend(uid, r.from, uid);
  save();
  return { ok: accept, friendId: accept ? r.from : undefined };
}

export function friendsOf(uid: string, rev = 0): { person: SeedPerson; since: string; last?: ChatMessage }[] {
  void rev;
  const s = social();
  return s.friends
    .filter((f) => (f.a === uid || f.b === uid) && !isBlockedPair(uid, f.a === uid ? f.b : f.a))   // 차단은 양방향
    .map((f) => {
      const other = f.a === uid ? f.b : f.a;
      const msgs = s.messages.filter((m) => m.key === pairKey(uid, other));
      return { person: personById(other)!, since: f.since, last: msgs[msgs.length - 1] };
    })
    .filter((x) => x.person)
    .sort((x, y) => (y.last?.at ?? y.since).localeCompare(x.last?.at ?? x.since));
}

export function nextMatch(uid: string, rev = 0): string | undefined {
  void rev;
  return social().matches[uid]?.find((id) => !isBlockedPair(uid, id));
}
export function dismissMatch(uid: string): void {
  const q = social().matches[uid];
  const id = q && nextMatch(uid);
  if (q) social().matches[uid] = q.filter((x) => x !== id && !isBlockedPair(uid, x));
  save();
}

// ── X-06 · X-09 채팅 ─────────────────────────────────────
export function chatStateFor(me: Me, otherId: string, rev = 0): ChatState {
  void rev;
  const s = social();
  const other = personById(otherId);
  if (!other) return 'not_friends';
  const isFriend = s.friends.some((f) => pairKey(f.a, f.b) === pairKey(me.id, otherId));
  return chatState({ id: me.id, cohort: me.cohort, status: 'active' }, { id: other.id, cohort: other.cohort, status: 'active' }, isFriend, ctxFor(s));
}

export function messagesWith(uid: string, otherId: string, rev = 0): ChatMessage[] {
  void rev;
  return social().messages.filter((m) => m.key === pairKey(uid, otherId));
}

export type SendResult = { ok: true } | { ok: false; reason: 'not_friends' | 'read_only' | 'empty' | 'contact_blocked' };

/** 서버 send_message와 같은 순서: 친구 → 상호작용 가능 → 내용 → 미성년 연락처 차단. 성인의 경고는 보내기 전 화면(UX)이 맡는다. */
export function sendMessage(me: Me, otherId: string, body: string): SendResult {
  const st = chatStateFor(me, otherId);
  if (st === 'not_friends') return { ok: false, reason: 'not_friends' };
  if (st === 'read_only') return { ok: false, reason: 'read_only' };
  if (!body.trim() || body.length > 1000) return { ok: false, reason: 'empty' };
  if (chatSafetyDecision(body, me.cohort).action === 'block') return { ok: false, reason: 'contact_blocked' };
  const s = social();
  s.messages.push({ id: newId(), key: pairKey(me.id, otherId), from: me.id, body: body.trim(), at: new Date().toISOString() });
  s.pendingReplies.push({ key: pairKey(me.id, otherId), from: otherId, to: me.id, due: Date.now() + demoDelay.chatReply });
  save();
  return { ok: true };
}

const FRIEND_REPLIES: Record<Language, { r: string; tr: string }[]> = {
  ja: [
    { r: 'ありがとう！そう言ってもらえてうれしいな。', tr: '고마워요! 그렇게 말해 주니 기뻐요.' },
    { r: '週末は何をする予定？', tr: '주말에는 뭐 할 예정이에요?' },
    { r: 'いいね！今度おすすめのカフェを教えてね。', tr: '좋네요! 다음에 추천 카페 알려 줘요.' },
    { r: 'その表現、とても自然だよ！', tr: '그 표현, 아주 자연스러워요!' },
  ],
  ko: [
    { r: '고마워요! 그렇게 말해 주니까 기분이 좋네요.', tr: 'ありがとう！そう言ってもらえてうれしいです。' },
    { r: '주말에는 뭐 할 계획이에요?', tr: '週末は何をする予定ですか？' },
    { r: '좋네요! 다음에 추천하는 카페도 알려 주세요.', tr: 'いいですね！今度おすすめのカフェも教えてください。' },
    { r: '그 표현, 정말 자연스러워요!', tr: 'その表現、とても自然ですよ！' },
  ],
};

export type TranslateResult = { ok: true; text: string; cached: boolean } | { ok: false; reason: 'limit' | 'not_found' };

/** 해석 보기(AI 번역). 이미 만든 번역은 다시 봐도 AI 사용량에 세지 않는다(AI4). */
export async function translateMessage(me: Me, msgId: string, provider: AiProvider = scriptedProvider): Promise<TranslateResult> {
  const s = social();
  const m = s.messages.find((x) => x.id === msgId);
  if (!m) return { ok: false, reason: 'not_found' };
  if (m.translation) return { ok: true, text: m.translation, cached: true };
  const u = aiUsageOf(me.id);
  const j = judgeAiCall(u.used, { kind: 'translation', cachedTranslation: false });
  if (!j.allowed) return { ok: false, reason: 'limit' };
  const from: Language = m.from === me.id ? me.native : personById(m.from)?.native ?? 'ja';
  const text = m.seedTranslation ?? (await provider.translate(m.body, from, from === 'ko' ? 'ja' : 'ko'));
  m.translation = text;
  u.used += 1;
  save();
  return { ok: true, text, cached: false };
}

// ── X-07 AI 캐릭터 ──────────────────────────────────────
export function aiUsageOf(uid: string) {
  const s = social();
  let u = s.ai[uid];
  if (!u || u.date !== kstDate()) {
    u = { date: kstDate(), used: 0, intro: u?.intro ?? [], logs: u?.logs ?? {} };
    s.ai[uid] = u;
  }
  return u;
}

/** 내 그룹 · 내 학습 언어에 맞는 AI 캐릭터. 미성년은 minor_ok만. */
export function aiCharactersFor(me: Me): SeedAiCharacter[] {
  return AI_CHARACTERS.filter((c) => c.language === me.learning && (me.cohort === 'adult' || c.minor_ok));
}
export const aiCharacter = (id: string) => AI_CHARACTERS.find((c) => c.id === id);

/** 오늘 쓴 AI 호출 수. rev는 다시 읽게 하려는 표시. */
export function aiUsedToday(uid: string, rev = 0): number {
  void rev;
  return aiUsageOf(uid).used;
}

export function aiLog(uid: string, charId: string, rev = 0): AiMessage[] {
  void rev;
  return aiUsageOf(uid).logs[charId] ?? [];
}
export const aiIntroSeen = (uid: string, charId: string) => aiUsageOf(uid).intro.includes(charId);
export function markAiIntroSeen(uid: string, charId: string): void {
  const u = aiUsageOf(uid);
  if (!u.intro.includes(charId)) u.intro.push(charId);
  save();
}

export type AiSendResult = { ok: true } | { ok: false; reason: 'limit' | 'empty' | 'not_allowed' };

/** 캐릭터와 대화 한 턴. AI 호출 1건으로 세고(AI4), 응답은 `{reply, translation, correction?}`. */
export async function sendAiMessage(me: Me, charId: string, text: string, provider: AiProvider = scriptedProvider): Promise<AiSendResult> {
  const ch = aiCharacter(charId);
  if (!ch || !aiCharactersFor(me).some((c) => c.id === charId)) return { ok: false, reason: 'not_allowed' };
  if (!text.trim()) return { ok: false, reason: 'empty' };
  const u = aiUsageOf(me.id);
  if (!judgeAiCall(u.used, { kind: 'chat' }).allowed) return { ok: false, reason: 'limit' };
  const log = (u.logs[charId] ??= []);
  const mine: AiMessage = { id: newId(), role: 'user', text: text.trim(), at: new Date().toISOString() };
  log.push(mine);
  u.used += 1;
  save();
  const turn = log.filter((m) => m.role === 'user').length - 1;
  const res = await provider.chat({ characterId: charId, language: ch.language, turn, text: mine.text, cohort: me.cohort });
  log.push({ id: newId(), role: 'ai', text: res.reply, translation: res.translation, correction: res.correction, at: new Date().toISOString() });
  save();
  return { ok: true };
}

export function savePhrase(uid: string, charId: string, msgId: string): void {
  const m = aiUsageOf(uid).logs[charId]?.find((x) => x.id === msgId);
  if (!m?.correction || m.correctionSaved) return;
  m.correctionSaved = true;
  const st = userState(uid);
  st.learn ??= { done: {}, written: {}, bookmarks: [], slangSaved: [], slangConfirmed: [], nativeAnswered: [], thanked: [] };
  (st.learn.phrases ??= []).push({ id: m.id, text: m.correction.better, note: m.correction.original });
  save();
}

// ── X-07 원어민에게 물어보기 (ask_natives) · X-08 커뮤니티 ─────
/** 같은 그룹에만 보이는 질문 미션을 만든다(cohort_scope = 내 그룹, L4). */
export function askNatives(me: Me, text: string): { ok: true; id: string } | { ok: false; reason: 'invalid' | 'contact_blocked' } {
  if (!text.trim() || text.length > 300) return { ok: false, reason: 'invalid' };
  // 미성년은 질문에도 연락처 · 링크를 쓸 수 없다(서버 ask_natives와 같은 규칙)
  if (chatSafetyDecision(text, me.cohort).action === 'block') return { ok: false, reason: 'contact_blocked' };
  const s = social();
  const q: UserQuestion = { id: `q-${newId()}`, ownerId: me.id, text: text.trim(), language: me.learning, cohort: me.cohort, createdAt: new Date().toISOString(), answers: [], due: Date.now() + demoDelay.answer };
  s.questions.push(q);
  save();
  return { ok: true, id: q.id };
}
export function questionById(id: string, rev = 0): UserQuestion | undefined {
  void rev;
  return social().questions.find((q) => q.id === id);
}

/** 내가 볼 수 있는 질문: 같은 그룹 것만(L4). */
export function questionsFor(cohort: Cohort, rev = 0, viewerId?: string): UserQuestion[] {
  void rev;
  return social().questions.filter((q) => q.cohort === cohort && !(viewerId && isBlockedPair(viewerId, q.ownerId)));   // 차단한 사람의 질문은 숨긴다
}

export function answerQuestion(me: Me, qid: string, text: string): 'ok' | 'not_native' | 'empty' | 'own' | 'contact_blocked' {
  const q = questionById(qid);
  if (!q || q.cohort !== me.cohort) return 'not_native';
  if (q.ownerId === me.id) return 'own';
  if (q.language !== me.native) return 'not_native';
  if (!text.trim()) return 'empty';
  if (chatSafetyDecision(text, me.cohort).action === 'block') return 'contact_blocked';
  q.answers.push({ id: newId(), authorId: me.id, text: text.trim(), demo: false, at: new Date().toISOString() });
  grant(me.id, `native-answer:${qid}`, { tokens: TOKEN_REWARD_NATIVE_ANSWER, xp: XP.native_answer });
  save();
  return 'ok';
}

const DEMO_ANSWERS: Record<Language, string[]> = {
  ja: ['それは「〜と思う」くらいの軽い感じで言うと自然ですよ。', '友だちには「〜だよね」と言う人が多いです。'],
  ko: ['그건 「~인 것 같아요」 정도로 가볍게 말하면 자연스러워요.', '친구한테는 보통 「~잖아」라고 많이 말해요.'],
};

// ── 데모 상대의 반응: WorldWatcher가 1초마다 부른다 ─────────────
export function processSocial(me: Me): void {
  const s = social();
  const now = Date.now();
  let changed = false;
  for (const r of s.requests) {
    if (r.status !== 'pending' || r.from !== me.id) continue;
    if (isRequestExpired(r.createdAt, now, FRIEND_REQUEST_EXPIRE_DAYS)) {
      r.status = 'expired';
      changed = true;
    } else if (r.due && r.due <= now) {
      const p = personById(r.to);
      if (!p) continue;
      r.status = 'accepted';
      r.due = undefined;
      befriend(me.id, p.id, me.id);
      notify(me.id, 'friend_accepted', { name: p.nickname });
      changed = true;
    }
  }
  const due = s.pendingReplies.filter((p) => p.to === me.id && p.due <= now);
  if (due.length) {
    s.pendingReplies = s.pendingReplies.filter((p) => !due.includes(p));
    for (const d of due) {
      const person = personById(d.from);
      if (!person || chatStateFor(me, d.from) !== 'open') continue;
      const mine = s.messages.filter((m) => m.key === d.key && m.from === me.id).length;
      const line = FRIEND_REPLIES[person.native][(mine - 1 + 4) % 4]!;
      s.messages.push({ id: newId(), key: d.key, from: d.from, body: line.r, at: new Date().toISOString(), seedTranslation: line.tr });
    }
    changed = true;
  }
  for (const q of s.questions) {
    if (q.ownerId !== me.id || !q.due || q.due > now) continue;
    q.due = undefined;
    const natives = EXCHANGE_PEOPLE.filter((p) => p.cohort === q.cohort && p.native === q.language).slice(0, 2);
    natives.forEach((p, i) => q.answers.push({ id: newId(), authorId: p.id, text: DEMO_ANSWERS[q.language][i]!, demo: true, at: new Date().toISOString() }));
    changed = true;
  }
  if (changed) save();
}


// 개발 · E2E: 모의 서버 빌드에서만 노출(__naruWorld와 같은 이유).
if (process.env.EXPO_PUBLIC_NARU_MOCK === '1') (globalThis as { __naruSocial?: unknown }).__naruSocial = { social, personById };

// ── S-03 차단 목록 ───────────────────────────────────────
/** 내가 차단한 사람들(해제할 수 있다). */
export function blockedBy(uid: string, rev = 0): { id: string; nickname: string; country: 'kr' | 'jp' }[] {
  void rev;
  return social().blocks
    .filter(([a]) => a === uid)
    .map(([, b]) => personById(b) ?? { id: b, nickname: b, country: 'kr' as const })
    .map((p) => ({ id: p.id, nickname: p.nickname, country: p.country }));
}
export function unblockUser(uid: string, other: string): void {
  const s = social();
  s.blocks = s.blocks.filter(([a, b]) => !(a === uid && b === other));
  save();
}
