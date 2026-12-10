// 상황 학습 · 신조어 (L-01 ~ L-10). 판정은 src/core/answers.ts를 그대로 쓴다.
import { AGE_BANDS, SLANG_VERIFY_THRESHOLD, TOKEN_REWARD_NATIVE_ANSWER, TOKEN_REWARD_THANKED, XP } from '@/core/constants';
import { missionVisibleTo, shouldCollapseAiExamples, sortBandsForViewer, type AgeBand, type AnswerBand } from '@/core/answers';
import type { Language } from '@/core/types';
import { asAi, type AiText } from '@/ui/aiText';
import { CATEGORIES, MISSION_SEEDS, type Category, type MissionSeed, type Naturalness } from './missionsSeed';
import { PEOPLE, SLANG, type SeedPerson, type SeedSlang } from './seed';
import { completeMission, grant, learnState, mutateLearn } from './store';

export { CATEGORIES };
export type { Category, MissionSeed, Naturalness };

/** L-02 · L-03: 미성년에게는 성인 지향 미션을 숨긴다. */
export function visibleMissions(cohort: 'minor' | 'adult', category: Category | 'all' = 'all'): MissionSeed[] {
  return MISSION_SEEDS.filter(
    (m) => missionVisibleTo({ origin: 'curated', minCohort: m.adultOnly ? 'adult' : undefined }, cohort) && (category === 'all' || m.category === category),
  );
}

export const missionById = (id: string): MissionSeed | undefined => MISSION_SEEDS.find((m) => m.id === id);

export interface Choice {
  id: string;
  text: string;
  level: Naturalness;
}

/** 표현 선택지 3개(순서는 미션마다 고정되되 정답이 항상 첫째가 아니게). */
export function choicesFor(m: MissionSeed, lang: Language): Choice[] {
  const p = m.pack[lang];
  const all: Choice[] = [
    { id: 'natural', text: p.natural, level: 'natural' },
    { id: 'stiff', text: p.stiff, level: 'stiff' },
    { id: 'awkward', text: p.awkward, level: 'awkward' },
  ];
  const k = m.id.length % 3;
  return [...all.slice(k), ...all.slice(0, k)];
}

// ── 원어민 답변 (L-05 · L-06) ────────────────────────────
export interface NativeAnswer {
  id: string;
  text: string;
  note: { ko: string; ja: string };
  band: AnswerBand;
  person: SeedPerson;
}

const BANDS_ADULT: AnswerBand[] = ['common', '20s', '30s'];
const BANDS_MINOR: AnswerBand[] = ['common', 'teens', 'teens'];

/** 학습 언어를 모국어로 쓰는 같은 그룹 데모 원어민들의 답변 3개. */
export function nativeAnswers(m: MissionSeed, lang: Language, cohort: 'minor' | 'adult'): NativeAnswer[] {
  const p = m.pack[lang];
  const authors = PEOPLE.filter((x) => x.native === lang && x.cohort === cohort);
  const texts = [p.natural, p.alt, p.stiff];
  const bands = cohort === 'minor' ? BANDS_MINOR : BANDS_ADULT;
  return texts.map((text, i) => ({
    id: `${m.id}:${lang}:${i}`,
    text,
    note: i === 2 ? { ko: '격식 있는 자리에서 쓰는 말투예요.', ja: 'かしこまった場面で使う言い方です。' } : p.tip,
    band: bands[i]!,
    person: authors[i % Math.max(1, authors.length)]!,
  })).filter((a) => !!a.person);
}

/** L-05: 고른 연령대 → 공통 → 나머지 순서. 선택한 연령대의 답변만 보여 준다(공통은 항상 함께). */
export function answersForBand(list: NativeAnswer[], band: AnswerBand): NativeAnswer[] {
  const order = sortBandsForViewer(band as AgeBand);
  return list.filter((a) => a.band === band || a.band === 'common').sort((x, y) => order.indexOf(x.band) - order.indexOf(y.band));
}

export function bandsPresent(list: NativeAnswer[]): AnswerBand[] {
  return ([...AGE_BANDS, 'common'] as AnswerBand[]).filter((b) => list.some((a) => a.band === b));
}

/** L-06: AI 예시는 AiText로만 다룬다(<AiContent>가 배지를 붙인다). 원어민 답변이 3개 이상이면 접는다. */
export function aiExample(m: MissionSeed, lang: Language): AiText {
  return asAi(m.pack[lang].alt, 'example');
}
export const collapseAi = (nativeCount: number) => shouldCollapseAiExamples(nativeCount);

// ── 완료 · 북마크 · 감사 ─────────────────────────────────
export function isDone(uid: string, id: string): boolean {
  return id in learnState(uid).done;
}

/** L-07: 직접 쓰기 제출 → 미션 완료 기록 + XP(하루 1회 연속 인정). */
export function submitWritten(uid: string, id: string, text: string): void {
  const t = text.trim();
  if (!t) throw new Error('naru:empty_answer');
  mutateLearn(uid, (l) => {
    l.done[id] ??= 'write';
    l.written[id] = t;
  });
  grant(uid, `mission:${id}`, { xp: XP.mission_complete });
  completeMission(uid, false);
}

/** L-08: 말로 답하기를 마치면 완료 기록(녹음 제출은 submitRecording이 한다). */
export function markSpoken(uid: string, id: string): void {
  mutateLearn(uid, (l) => {
    l.done[id] = 'speak';
  });
  grant(uid, `mission:${id}`, { xp: XP.mission_complete + XP.mission_spoken_bonus });
}

export const isBookmarked = (uid: string, key: string) => learnState(uid).bookmarks.includes(key);
export function toggleBookmark(uid: string, key: string): void {
  mutateLearn(uid, (l) => {
    l.bookmarks = l.bookmarks.includes(key) ? l.bookmarks.filter((x) => x !== key) : [...l.bookmarks, key];
  });
}

/** L-09: 감사해요. 같은 (보낸 사람:대상)은 한 번만. */
export function thankAnswer(uid: string, answerId: string): boolean {
  const l = learnState(uid);
  if (l.thanked.includes(answerId)) return false;
  mutateLearn(uid, (s) => void s.thanked.push(answerId));
  void TOKEN_REWARD_THANKED;   // 작성자(데모)에게 토큰 +1 · RP +1은 서버가 지급 — 모의 세상에서는 내 지갑이 바뀌지 않는다
  return true;
}

/** 원어민이 쓰는 답변: 토큰 +3 · XP +10 (대상 = 답변 id). */
export function submitNativeAnswer(uid: string, missionId: string, text: string): void {
  if (!text.trim()) throw new Error('naru:empty_answer');
  mutateLearn(uid, (l) => {
    if (!l.nativeAnswered.includes(missionId)) l.nativeAnswered.push(missionId);
  });
  grant(uid, `native-answer:${missionId}`, { tokens: TOKEN_REWARD_NATIVE_ANSWER, xp: XP.native_answer });
}
export const nativeAnswered = (uid: string, id: string) => learnState(uid).nativeAnswered.includes(id);

// ── 신조어 (L-10) ────────────────────────────────────────
export interface SlangView extends SeedSlang {
  count: number;
  verified: boolean;
  saved: boolean;
  confirmedByMe: boolean;
}

export function slangList(uid: string, lang: Language): SlangView[] {
  const l = learnState(uid);
  return SLANG.filter((s) => s.language === lang).map((s) => {
    const mine = l.slangConfirmed.includes(s.id);
    const count = s.confirms + (mine ? 1 : 0);
    return { ...s, count, verified: count >= SLANG_VERIFY_THRESHOLD, saved: l.slangSaved.includes(s.id), confirmedByMe: mine };
  });
}

export function saveSlang(uid: string, id: string): void {
  mutateLearn(uid, (l) => {
    l.slangSaved = l.slangSaved.includes(id) ? l.slangSaved.filter((x) => x !== id) : [...l.slangSaved, id];
  });
}

/** 모국어 사용자만, 1인 1회. 3명이 되면 "원어민 확인됨"으로 올라간다. */
export function confirmSlang(uid: string, nativeLang: Language, id: string): 'ok' | 'not_native' | 'already' {
  const s = SLANG.find((x) => x.id === id);
  if (!s || s.language !== nativeLang) return 'not_native';
  if (learnState(uid).slangConfirmed.includes(id)) return 'already';
  mutateLearn(uid, (l) => void l.slangConfirmed.push(id));
  return 'ok';
}

export function savedExpressions(uid: string): { missions: { m: MissionSeed; key: string }[]; slang: SeedSlang[]; phrases: { id: string; text: string; note: string }[] } {
  const l = learnState(uid);
  return {
    missions: l.bookmarks.map((key) => ({ key, m: missionById(key.split(':')[0]!)! })).filter((x) => x.m),
    slang: SLANG.filter((s) => l.slangSaved.includes(s.id)),
    phrases: l.phrases ?? [],
  };
}
