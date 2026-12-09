import { ADULT_AGE, MIN_SIGNUP_AGE } from './constants';
import type { Cohort, Country, DateString } from './types';
import { ageOn } from '../lib/time';

/** 만 14세 미만 — 가입 불가 (A-02). */
export function isBelowMinSignupAge(birthDate: DateString, now: Date): boolean {
  return ageOn(birthDate, now) < MIN_SIGNUP_AGE;
}

/** 그룹 판정: KR 만 19세, JP 만 18세부터 성인 (C2). 서버가 최종 판정하고 클라이언트 값은 믿지 않는다. */
export function cohortOf(birthDate: DateString, country: Country, now: Date): Cohort {
  return ageOn(birthDate, now) >= ADULT_AGE[country] ? 'adult' : 'minor';
}

/** 이전 계산 시각에는 미성년, 지금은 성인 → 전환 (C3). */
export function becameAdult(birthDate: DateString, country: Country, previous: Date, now: Date): boolean {
  return cohortOf(birthDate, country, previous) === 'minor' && cohortOf(birthDate, country, now) === 'adult';
}
