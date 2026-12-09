import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  averageScore, canEvaluate, canPlayRecording, validateComment, validateRecordingDuration, validateScores, validateVisibility,
  type EvalRecording, type Evaluator,
} from '../../src/core/evaluation';
import { addDays } from '../../src/lib/time';
import { currentStreak, isPerfectDay, countsForStreak, streakReward, todayProgress } from '../../src/core/streak';

const noBlocks = { isBlocked: () => false };
const evaluator: Evaluator = { id: 'e', nativeLanguage: 'ko', cohort: 'adult', status: 'active' };
const rec: EvalRecording = { ownerId: 'o', language: 'ko', cohort: 'adult', ownerStatus: 'active', evaluatorIds: [], visibility: 'evaluators_only' };

test('D-04 자격: 모국어 == 녹음 언어 + 같은 그룹 + 차단 아님이면 가능', () => {
  assert.deepEqual(canEvaluate(evaluator, rec, noBlocks), { ok: true });
});
test('D-04 본인 녹음은 평가 불가', () => {
  assert.deepEqual(canEvaluate({ ...evaluator, id: 'o' }, rec, noBlocks), { ok: false, reason: 'self' });
});
test('S-07 D-04 restricted 평가자는 평가 불가 (M1), 상대가 restricted인 녹음은 canInteract로 통과', () => {
  assert.deepEqual(canEvaluate({ ...evaluator, status: 'restricted' }, rec, noBlocks), { ok: false, reason: 'restricted' });
  assert.equal(canEvaluate(evaluator, { ...rec, ownerStatus: 'restricted' }, noBlocks).ok, true);
});
test('D-04 모국어가 다르면 평가 불가', () => {
  assert.deepEqual(canEvaluate({ ...evaluator, nativeLanguage: 'ja' }, rec, noBlocks), { ok: false, reason: 'language_mismatch' });
});
test('S-09 D-04 미성년 ↔ 성인은 평가 불가', () => {
  assert.deepEqual(canEvaluate({ ...evaluator, cohort: 'minor' }, rec, noBlocks), { ok: false, reason: 'cannot_interact' });
});
test('S-02 D-04 차단 관계면 평가 불가', () => {
  assert.deepEqual(canEvaluate(evaluator, rec, { isBlocked: (a, b) => a === 'o' && b === 'e' }), { ok: false, reason: 'cannot_interact' });
});
test('D-04 같은 평가자가 두 번 평가 불가(V3)', () => {
  assert.deepEqual(canEvaluate(evaluator, { ...rec, evaluatorIds: ['e'] }, noBlocks), { ok: false, reason: 'already_evaluated' });
});
test('D-04 녹음당 3명: 3명이면 4번째 불가, 2명이면 가능', () => {
  assert.equal(canEvaluate(evaluator, { ...rec, evaluatorIds: ['x', 'y'] }, noBlocks).ok, true);
  assert.deepEqual(canEvaluate(evaluator, { ...rec, evaluatorIds: ['x', 'y', 'z'] }, noBlocks), { ok: false, reason: 'full' });
});

test('D-04 점수 검증: 4항목 모두 1~5 정수', () => {
  const ok = { pronunciation: 5, intonation: 1, speed: 3, naturalness: 4 };
  assert.equal(validateScores(ok).ok, true);
  assert.equal(validateScores({ ...ok, speed: 0 }).ok, false);
  assert.equal(validateScores({ ...ok, speed: 6 }).ok, false);
  assert.equal(validateScores({ ...ok, speed: 3.5 }).ok, false);
  assert.equal(validateScores({ pronunciation: 5, intonation: 5, speed: 5 } as never).ok, false);
});
test('D-05 평균은 4항목 평균, 소수 1자리', () => {
  assert.equal(averageScore({ pronunciation: 5, intonation: 4, speed: 4, naturalness: 4 }), 4.3);
  assert.equal(averageScore({ pronunciation: 1, intonation: 1, speed: 1, naturalness: 1 }), 1);
});
test('D-04 코멘트는 200자까지', () => {
  assert.equal(validateComment('a'.repeat(200)).ok, true);
  assert.equal(validateComment('a'.repeat(201)).ok, false);
  assert.equal(validateComment(undefined).ok, true);
});
test('D-03 공개 범위 없이는 제출 불가(V1), 두 값만 허용', () => {
  assert.equal(validateVisibility(undefined).ok, false);
  assert.equal(validateVisibility('everyone').ok, false);
  assert.equal(validateVisibility('evaluators_only').ok, true);
  assert.equal(validateVisibility('all_learners').ok, true);
});
test('D-02 녹음 길이 0.5~30초 경계', () => {
  assert.equal(validateRecordingDuration(0.49).ok, false);
  assert.equal(validateRecordingDuration(0.5).ok, true);
  assert.equal(validateRecordingDuration(30).ok, true);
  assert.equal(validateRecordingDuration(30.01).ok, false);
});

const viewer = (o: Partial<{ id: string; nativeLanguage: 'ko' | 'ja'; cohort: 'minor' | 'adult'; status: 'active' | 'suspended' }> = {}) =>
  ({ id: 'v', nativeLanguage: 'ko' as const, cohort: 'adult' as const, status: 'active' as const, ...o });
test('D-05 재생: 녹음자 본인은 항상, 평가자 전용은 모국어 사용자만(V4)', () => {
  assert.equal(canPlayRecording(viewer({ id: 'o', nativeLanguage: 'ja' }), rec, noBlocks), true);
  assert.equal(canPlayRecording(viewer(), rec, noBlocks), true);
  assert.equal(canPlayRecording(viewer({ nativeLanguage: 'ja' }), rec, noBlocks), false);
});
test('D-05 재생: all_learners도 같은 그룹의 학습자만, 미성년↔성인은 불가', () => {
  const open = { ...rec, visibility: 'all_learners' as const };
  assert.equal(canPlayRecording(viewer({ nativeLanguage: 'ja' }), open, noBlocks), true);
  assert.equal(canPlayRecording(viewer({ nativeLanguage: 'ja', cohort: 'minor' }), open, noBlocks), false);
});

// ── streak ──
test('H-02 오늘 할 일 진행도 0/2 → 1/2 → 2/2', () => {
  assert.deepEqual(todayProgress({ dailyDone: false, missionDone: false }), { done: 0, total: 2 });
  assert.deepEqual(todayProgress({ dailyDone: true, missionDone: false }), { done: 1, total: 2 });
  assert.deepEqual(todayProgress({ dailyDone: true, missionDone: true }), { done: 2, total: 2 });
});
test('H-02 1개 이상이면 연속 인정, 2개면 완벽한 하루', () => {
  assert.equal(countsForStreak({ dailyDone: false, missionDone: false }), false);
  assert.equal(countsForStreak({ dailyDone: false, missionDone: true }), true);
  assert.equal(isPerfectDay({ dailyDone: true, missionDone: false }), false);
  assert.equal(isPerfectDay({ dailyDone: true, missionDone: true }), true);
});
test('H-01 연속 일수: 오늘까지 이어진 날 수와 시작 날짜', () => {
  const days = ['2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09'];
  assert.deepEqual(currentStreak(days, '2026-12-09'), { days: 5, startDate: '2026-12-05' });
});
test('H-01 오늘 아직 안 했어도 어제까지 이어졌으면 유지, 어제도 비면 0 (H3)', () => {
  assert.deepEqual(currentStreak(['2026-12-07', '2026-12-08'], '2026-12-09'), { days: 2, startDate: '2026-12-07' });
  assert.deepEqual(currentStreak(['2026-12-07'], '2026-12-09'), { days: 0, startDate: null });
});
test('H-01 하루 빠지면 그 뒤부터 새로 센다', () => {
  assert.deepEqual(currentStreak(['2026-12-01', '2026-12-02', '2026-12-04', '2026-12-05'], '2026-12-05'), { days: 2, startDate: '2026-12-04' });
});
test('R-03 연속 보상: 오늘 달성한 7일째에 지급, 13일째 없음, 14일째 지급', () => {
  const run = (n: number) => Array.from({ length: n }, (_, i) => addDays('2026-12-01', i));
  assert.deepEqual(streakReward(run(7), '2026-12-07'), { n: 1, targetId: 'streak7:2026-12-01:1' });
  assert.equal(streakReward(run(13), '2026-12-13'), null);
  assert.deepEqual(streakReward(run(14), '2026-12-14'), { n: 2, targetId: 'streak7:2026-12-01:2' });
});
test('R-03 연속이 끊긴 뒤 새 연속 7일째는 새 시작 날짜 키', () => {
  const days = ['2026-12-01', '2026-12-02', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10'];
  assert.deepEqual(streakReward(days, '2026-12-10'), { n: 1, targetId: 'streak7:2026-12-04:1' });
});
test('R-03 오늘 아직 안 한 날은 연속 보상 없음', () => {
  assert.equal(streakReward(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07'], '2026-12-08'), null);
});
