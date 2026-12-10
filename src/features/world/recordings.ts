// 오늘의 한 문장 녹음 · 평가 (D-01 ~ D-05). 판정은 src/core를 그대로 쓴다.
import { averageScore, canEvaluate, validateComment, validateScores, validateVisibility, type Evaluator, type EvalRecording } from '@/core/evaluation';
import { EVAL_CRITERIA, TOKEN_REWARD_VOICE_EVAL, TOKEN_REWARD_THANKED, XP, MAX_EVALUATORS_PER_RECORDING, DAILY_XP_EVAL_LIMIT } from '@/core/constants';
import { kstDate } from '@/lib/time';
import { loadClipUrl, removeClip, saveClip } from './audioStore';
import { PEOPLE, type SeedPerson } from './seed';
import { completeDaily, completeMission, getWorld, grant, notify, touchWorld, type Evaluation, type Recording, type Scores } from './store';
import { isHiddenFor } from './safety';

const audio = new Map<string, string>();
/** 녹음 파일은 이 탭 메모리에만 둔다(서버에 올리지 않는 데모). 새로고침하면 다시 들을 수 없다. */
export const setAudio = (id: string, uri: string) => {
  audio.set(id, uri);
  void saveClip(id, uri);   // 모의 모드: IndexedDB에도 저장 → 새로고침 후에도 재생
};
/** 메모리에 없으면 IndexedDB에서 꺼낸다(모의 모드). */
export async function getAudio(id: string): Promise<string | undefined> {
  const mem = audio.get(id);
  if (mem) return mem;
  const url = await loadClipUrl(id);
  if (url) audio.set(id, url);
  return url;
}
function dropAudio(id: string) {
  const uri = audio.get(id);
  if (uri && typeof URL !== 'undefined' && uri.startsWith('blob:')) URL.revokeObjectURL(uri);
  audio.delete(id);
  void removeClip(id);
}

const rid = () => `r-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** 데모 원어민이 남기는 코멘트(자연스러운 문장). 점수에 따라 고른다. */
const COMMENTS: Record<'ko' | 'ja', { good: string[]; improve: string[] }> = {
  ko: {
    good: ['또박또박 잘 읽었어요. 속도가 딱 좋아요.', '억양이 자연스러워서 듣기 편했어요!', '발음이 정확해서 한 번에 알아들었어요.', '끝까지 자신 있게 말해 줘서 좋았어요.'],
    improve: ['문장 끝을 조금만 더 내려 주면 더 자연스러워요.', '“ㅇ” 받침 소리를 조금 더 길게 내 보세요.', '쉼표에서 한 박자만 쉬어 보세요.', '조금만 천천히 말하면 더 또렷해요.'],
  },
  ja: {
    good: ['はっきり読めていて、聞き取りやすかったです。', 'イントネーションが自然でとても良かったです！', '発音が正確で、すぐに理解できました。', '最後まで自信を持って話せていました。'],
    improve: ['文の終わりを少し下げると、もっと自然になります。', '「っ」の間を少しだけ意識してみてください。', '読点のところで一拍おいてみましょう。', 'もう少しゆっくり話すと、さらに明瞭になります。'],
  },
};

const pick = <T,>(arr: T[], seed: number): T => arr[Math.floor(Math.abs(seed)) % arr.length]!;

/** 내 학습 언어에 맞는 원어민(=그 언어가 모국어)이고 같은 연령 그룹인 데모 사람들. */
export function evaluatorsFor(language: 'ko' | 'ja', cohort: 'minor' | 'adult'): SeedPerson[] {
  return PEOPLE.filter((p) => p.native === language && p.cohort === cohort);
}

export function myRecordings(uid: string, rev = 0): Recording[] {
  void rev;
  return getWorld().recordings.filter((r) => r.ownerId === uid && !r.deleted).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function submitRecording(
  uid: string, cohort: 'minor' | 'adult', input: { sentence: string; language: 'ko' | 'ja'; visibility: string | undefined; seconds: number; source?: 'daily' | 'mission' },
): Recording {
  const v = validateVisibility(input.visibility);
  if (!v.ok) throw new Error('naru:visibility_required');
  const rec: Recording = {
    id: rid(), ownerId: uid, source: input.source ?? 'daily', sentence: input.sentence, language: input.language,
    visibility: input.visibility as Recording['visibility'], seconds: input.seconds, createdAt: new Date().toISOString(), evaluations: [], pending: [],
  };
  // 데모 원어민 2~3명이 몇 초 간격으로 평가한다(같은 그룹 · 같은 언어만).
  const count = Math.min(MAX_EVALUATORS_PER_RECORDING, evaluatorsFor(input.language, cohort).length);
  const base = Date.now();
  for (let i = 0; i < count; i += 1) rec.pending.push(base + 5000 + i * 7000);
  getWorld().recordings.push(rec);
  touchWorld();
  if (rec.source === 'daily') completeDaily(uid);
  else completeMission(uid, true);
  return rec;
}

export function deleteRecording(uid: string, id: string): void {
  const w = getWorld();
  const r = w.recordings.find((x) => x.id === id && x.ownerId === uid);
  if (r) {
    r.deleted = true;
    dropAudio(r.id);
  }
  w.recordings = w.recordings.filter((x) => !x.deleted);
  touchWorld();
}

/** 음성 동의 철회 + '비공개로 전환': 녹음은 남기고 본인만 재생, 새 평가는 받지 않는다(서버 owner_only). */
export function makeRecordingsPrivate(uid: string): void {
  for (const r of getWorld().recordings) {
    if (r.ownerId !== uid) continue;
    r.ownerOnly = true;
    r.pending = [];
  }
  touchWorld();
}

/** 음성 동의를 철회하고 '모두 삭제'를 고르면 내 녹음을 모두 지운다 (P06 이월 · 음성 삭제). */
export function deleteAllRecordings(uid: string): void {
  const w = getWorld();
  for (const r of w.recordings) if (r.ownerId === uid) dropAudio(r.id);
  w.recordings = w.recordings.filter((r) => r.ownerId !== uid);
  touchWorld();
}

function demoEvaluation(rec: Recording, cohort: 'minor' | 'adult', i: number): Evaluation | null {
  const who = evaluatorsFor(rec.language, cohort).filter((p) => !rec.evaluations.some((e) => e.evaluatorId === p.id));
  const p = who[i % Math.max(1, who.length)];
  if (!p) return null;
  const seed = rec.id.length * 7 + i * 3 + Math.floor(rec.seconds);
  const mk = (off: number): number => 3 + ((Math.abs(seed) + off) % 3);   // 3 ~ 5
  const scores: Scores = { pronunciation: mk(0), intonation: mk(1), speed: mk(2), naturalness: mk(3) };
  return {
    id: rid(), evaluatorId: p.id, name: p.nickname, country: p.country, level: p.level, scores,
    good: pick(COMMENTS[rec.language].good, seed + i), improve: pick(COMMENTS[rec.language].improve, seed + i * 2),
    createdAt: new Date().toISOString(), helpful: false, thanked: false, demo: true,
  };
}

/** 도착할 시각이 된 데모 평가를 만든다 → 알림. 화면의 감시자(WorldWatcher)가 1초마다 부른다. */
export function processPendingEvaluations(uid: string, cohort: 'minor' | 'adult'): void {
  const now = Date.now();
  let changed = false;
  for (const r of getWorld().recordings) {
    if (r.ownerId !== uid) continue;
    while (r.pending.length && r.pending[0]! <= now) {
      r.pending.shift();
      const ev = demoEvaluation(r, cohort, r.evaluations.length);
      if (ev) {
        r.evaluations.push(ev);
        notify(uid, 'evaluation_received', { name: ev.name });
      }
      changed = true;
    }
  }
  if (changed) touchWorld();
}

// ── 평가하기 (D-04) ──────────────────────────────────────
export interface PoolItem {
  id: string;
  person: SeedPerson;
  sentence: string;
  language: 'ko' | 'ja';
  seconds: number;
}

/** 평가할 녹음: 내가 모국어로 쓰는 언어를 배우는 같은 그룹의 데모 학습자. 이미 평가한 것은 빠진다. */
export function evaluationPool(uid: string, me: Evaluator, sentenceOf: (lang: 'ko' | 'ja') => string, rev = 0): PoolItem[] {
  void rev;
  const done = getWorld().evaluated[uid] ?? [];
  const date = kstDate();
  return PEOPLE.filter((p) => p.native !== me.nativeLanguage)
    .map((p, i) => ({ id: `pool:${p.id}:${date}`, person: p, sentence: sentenceOf(me.nativeLanguage), language: me.nativeLanguage, seconds: 3 + (i % 4) }))
    .filter((it) => !isHiddenFor(uid, 'recording', it.id, rev))   // 신고한 녹음은 다시 나오지 않는다
    .filter((it) => {
      const rec: EvalRecording = { ownerId: it.person.id, language: it.language, cohort: it.person.cohort, ownerStatus: 'active', evaluatorIds: done.includes(it.id) ? [me.id] : [], visibility: 'evaluators_only' };
      return canEvaluate(me, rec, { isBlocked: () => false }).ok;
    });
}

export function submitEvaluation(
  uid: string, me: Evaluator, item: PoolItem, input: { scores: Partial<Scores>; good?: string; improve?: string },
): { average: number } {
  const sv = validateScores(input.scores);
  if (!sv.ok) throw new Error('naru:invalid_scores');
  for (const c of [input.good, input.improve]) if (!validateComment(c).ok) throw new Error('naru:comment_too_long');
  const rec: EvalRecording = { ownerId: item.person.id, language: item.language, cohort: item.person.cohort, ownerStatus: 'active', evaluatorIds: (getWorld().evaluated[uid] ?? []).includes(item.id) ? [me.id] : [], visibility: 'evaluators_only' };
  const ok = canEvaluate(me, rec, { isBlocked: () => false });
  if (!ok.ok) throw new Error(`naru:${ok.reason}`);
  const w = getWorld();
  (w.evaluated[uid] ??= []).push(item.id);
  touchWorld();
  const count = (w.evaluated[uid] ?? []).length;
  // 평가 보상: 토큰 +5 · XP +15 (XP는 하루 20건까지 — 데모에서는 20건을 넘기기 어렵다)
  grant(uid, item.id, { tokens: TOKEN_REWARD_VOICE_EVAL, xp: count <= DAILY_XP_EVAL_LIMIT ? XP.voice_evaluation : 0 });
  // 데모 학습자가 잠시 뒤 고마워한다.
  setTimeout(() => notify(uid, 'thanked', { name: item.person.nickname }), 6000);
  return { average: averageScore(input.scores as Scores) };
}

export function markHelpful(uid: string, recId: string, evalId: string): void {
  const e = getWorld().recordings.find((r) => r.id === recId && r.ownerId === uid)?.evaluations.find((x) => x.id === evalId);
  if (!e || e.helpful) return;
  e.helpful = true;
  grant(uid, `helpful:${evalId}`, {});
  touchWorld();
}

export function markThanked(uid: string, recId: string, evalId: string): void {
  const e = getWorld().recordings.find((r) => r.id === recId && r.ownerId === uid)?.evaluations.find((x) => x.id === evalId);
  if (!e || e.thanked) return;
  e.thanked = true;
  grant(uid, `thanked:${evalId}`, {});   // 평가자(데모)에게 토큰 +1 — 데모라 내 지갑엔 영향이 없다.
  void TOKEN_REWARD_THANKED;
  touchWorld();
}

export function recordingAverage(r: Recording): { overall: number; byCriterion: Scores } | null {
  if (r.evaluations.length === 0) return null;
  const by = {} as Scores;
  for (const c of EVAL_CRITERIA) by[c] = Math.round((r.evaluations.reduce((a, e) => a + e.scores[c], 0) / r.evaluations.length) * 10) / 10;
  return { overall: averageScore(by), byCriterion: by };
}

export type { Recording, Evaluation };
