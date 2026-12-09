import { ADULT_AGE, MIN_SIGNUP_AGE } from './constants';
import type { Cohort, DateString } from './types';
import { ageOn } from '../lib/time';

/** 만 14세 미만 — 가입 불가 (A-02). */
export function isBelowMinSignupAge(birthDate: DateString, now: Date): boolean {
  return ageOn(birthDate, now) < MIN_SIGNUP_AGE;
}

/** 그룹 판정: 국적과 관계없이 만 19세부터 성인 (C2 · ADR-018). 국적은 입력이 아니다. 서버가 최종 판정하고 클라이언트 값은 믿지 않는다. */
export function cohortOf(birthDate: DateString, now: Date): Cohort {
  return ageOn(birthDate, now) >= ADULT_AGE ? 'adult' : 'minor';
}

/** 이전 계산 시각에는 미성년, 지금은 성인 → 전환 (C3). */
export function becameAdult(birthDate: DateString, previous: Date, now: Date): boolean {
  return cohortOf(birthDate, previous) === 'minor' && cohortOf(birthDate, now) === 'adult';
}
