import {
  DEFAULT_VISIBILITY, EVAL_COMMENT_MAX, EVAL_CRITERIA, EVAL_SCORE_MAX, EVAL_SCORE_MIN, MAX_EVALUATORS_PER_RECORDING,
  RECORDING_MAX_SECONDS, RECORDING_MIN_SECONDS, VISIBILITIES,
} from './constants';
import type { Validation } from './auth';
import { canInteract, isActionBlockedByStatus, type InteractContext } from './interact';
import type { AccountStatus, Cohort, Language } from './types';

export type Visibility = (typeof VISIBILITIES)[number];
export type Scores = Record<(typeof EVAL_CRITERIA)[number], number>;

export type Evaluator = { id: string; nativeLanguage: Language; cohort: Cohort; status: AccountStatus };
export type EvalRecording = {
  ownerId: string; language: Language; cohort: Cohort; ownerStatus: AccountStatus;
  evaluatorIds: readonly string[]; visibility: Visibility;
};

export type EligibilityResult =
  | { ok: true }
  | { ok: false; reason: 'self' | 'restricted' | 'language_mismatch' | 'cannot_interact' | 'already_evaluated' | 'full' };

/** V2 · V3: 모국어 == 녹음 언어 AND 본인 아님 AND canInteract, 중복 평가 불가, 녹음당 3명. */
export function canEvaluate(evaluator: Evaluator, rec: EvalRecording, ctx: InteractContext): EligibilityResult {
  if (evaluator.id === rec.ownerId) return { ok: false, reason: 'self' };
  if (isActionBlockedByStatus(evaluator.status, 'evaluation')) return { ok: false, reason: 'restricted' }; // M1
  if (evaluator.nativeLanguage !== rec.language) return { ok: false, reason: 'language_mismatch' };
  const owner = { id: rec.ownerId, cohort: rec.cohort, status: rec.ownerStatus };
  if (!canInteract(evaluator, owner, ctx)) return { ok: false, reason: 'cannot_interact' };
  if (rec.evaluatorIds.includes(evaluator.id)) return { ok: false, reason: 'already_evaluated' };
  if (rec.evaluatorIds.length >= MAX_EVALUATORS_PER_RECORDING) return { ok: false, reason: 'full' };
  return { ok: true };
}

export function validateScores(scores: Partial<Scores>): Validation<'invalid_scores'> {
  const ok = EVAL_CRITERIA.every((c) => {
    const v = scores[c];
    return typeof v === 'number' && Number.isInteger(v) && v >= EVAL_SCORE_MIN && v <= EVAL_SCORE_MAX;
  });
  return ok ? { ok: true } : { ok: false, reason: 'invalid_scores' };
}

/** 4항목 평균, 소수 1자리. */
export function averageScore(scores: Scores): number {
  const sum = EVAL_CRITERIA.reduce((acc, c) => acc + scores[c], 0);
  return Math.round((sum / EVAL_CRITERIA.length) * 10) / 10;
}

export function validateComment(comment: string | undefined): Validation<'too_long'> {
  return comment === undefined || Array.from(comment).length <= EVAL_COMMENT_MAX ? { ok: true } : { ok: false, reason: 'too_long' };
}

/** V1: 공개 범위 값이 없으면 제출 불가. 기본값은 UI가 evaluators_only로 채운다. */
export function validateVisibility(v: string | undefined): Validation<'visibility_required'> {
  return v !== undefined && (VISIBILITIES as readonly string[]).includes(v) ? { ok: true } : { ok: false, reason: 'visibility_required' };
}
export const defaultVisibility = (): Visibility => DEFAULT_VISIBILITY;

export function validateRecordingDuration(seconds: number): Validation<'too_short' | 'too_long'> {
  if (seconds < RECORDING_MIN_SECONDS) return { ok: false, reason: 'too_short' };
  if (seconds > RECORDING_MAX_SECONDS) return { ok: false, reason: 'too_long' };
  return { ok: true };
}

/**
 * V4 재생 권한: 녹음자 본인 + canInteract 통과자 중,
 * evaluators_only는 녹음 언어가 모국어인 사람만, all_learners는 그 언어를 배우는 사람(= 반대 모국어)까지.
 */
export function canPlayRecording(
  viewer: Evaluator,
  rec: Pick<EvalRecording, 'ownerId' | 'language' | 'cohort' | 'ownerStatus' | 'visibility'>,
  ctx: InteractContext,
): boolean {
  if (viewer.id === rec.ownerId) return true;
  const owner = { id: rec.ownerId, cohort: rec.cohort, status: rec.ownerStatus };
  if (!canInteract(viewer, owner, ctx)) return false;
  const isNative = viewer.nativeLanguage === rec.language;
  return rec.visibility === 'evaluators_only' ? isNative : true; // 두 언어뿐이므로 모국어가 아니면 학습자
}
