// 가입 흐름 판정 (A-01 · A-02 · A-06 · A-07 · A-09). 순수 TS — UI · 네트워크 없음.
import { ageOn } from '../lib/time';
import { isBelowMinSignupAge } from './cohort';
import { PASSWORD_MIN } from './constants';
import { validateNickname } from './profile';
import type { AccountStatus, Country, Language } from './types';

export type EntryRoute = '/login' | '/verify' | '/consent' | '/profile' | '/reconsent' | '/suspended' | '/(tabs)';

export interface EntryState {
  session: 'none' | 'demo' | 'user';
  emailVerified: boolean;
  hasProfile: boolean;
  status: AccountStatus;
  /** 동의 화면에서 필수 4종을 모두 체크했는가 (프로필 생성 때 서버로 함께 보낸다) */
  draftConsentsComplete: boolean;
  /** 현재 약관 버전과 다른 동의 종류 (프로필이 있는 사용자만 의미 있음) */
  reconsentNeeded: readonly string[];
}

/** 앱을 열었을 때 어디로 갈지. 흐름: 로그인 → 동의 → 프로필 → 홈. */
export function nextRoute(s: EntryState): EntryRoute {
  if (s.session === 'demo') return '/(tabs)';
  if (s.session === 'none') return '/login';
  if (!s.hasProfile) {
    if (!s.emailVerified) return '/verify';
    return s.draftConsentsComplete ? '/profile' : '/consent';
  }
  if (s.status === 'suspended' || s.status === 'banned') return '/suspended';
  if (s.reconsentNeeded.length > 0) return '/reconsent';
  return '/(tabs)';
}

// ── 생년월일 · 연령대 ───────────────────────────────────
const MIN_YEAR = 1920;

export type BirthDateProblem = 'invalid' | 'too_young';

/** 'YYYY-MM-DD' 가 실제 달력에 있는 날짜인가. */
function isRealDate(v: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

export function validateBirthDate(birthDate: string, now: Date = new Date()): { ok: true } | { ok: false; reason: BirthDateProblem } {
  if (!isRealDate(birthDate) || Number(birthDate.slice(0, 4)) < MIN_YEAR) return { ok: false, reason: 'invalid' };
  const age = ageOn(birthDate, now);
  if (age < 0) return { ok: false, reason: 'invalid' };
  if (isBelowMinSignupAge(birthDate, now)) return { ok: false, reason: 'too_young' };
  return { ok: true };
}

export type AgeBand = 'teens' | 'twenties' | 'thirties' | 'forties_plus';

/** 화면에 보여 주는 계산된 연령대. 입력은 생년월일뿐이다 (RULES 2장). 14세 미만 · 잘못된 값은 null. */
export function ageBandOf(birthDate: string, now: Date = new Date()): AgeBand | null {
  if (!validateBirthDate(birthDate, now).ok) return null;
  const age = ageOn(birthDate, now);
  if (age < 20) return 'teens';
  if (age < 30) return 'twenties';
  if (age < 40) return 'thirties';
  return 'forties_plus';
}

// ── 프로필 1단계 ──────────────────────────────────────
export const GENDERS = ['male', 'female', 'undisclosed'] as const;
export type Gender = (typeof GENDERS)[number];

export interface Step1Input {
  nickname: string;
  birthDate: string;
  gender: Gender | null;
  country: Country | null;
  nativeLanguage: Language | null;
  level: string | null;
  /** 서버 · mock이 알려 준 "이미 있는 닉네임인가" (대소문자 무시) */
  nicknameTaken: boolean;
}

export type Step1Errors = Partial<{
  nickname: 'too_short' | 'too_long' | 'bad_chars' | 'banned' | 'taken';
  birthDate: BirthDateProblem;
  gender: 'required';
  country: 'required';
  nativeLanguage: 'required';
  level: 'required';
}>;

const LEVEL_SET: readonly string[] = ['beginner', 'elementary_intermediate', 'intermediate_plus'];

export function validateProfileStep1(i: Step1Input, now: Date = new Date()): { ok: boolean; errors: Step1Errors } {
  const errors: Step1Errors = {};
  const nick = validateNickname(i.nickname);
  if (!nick.ok) errors.nickname = nick.reason;
  else if (i.nicknameTaken) errors.nickname = 'taken';
  const birth = validateBirthDate(i.birthDate, now);
  if (!birth.ok) errors.birthDate = birth.reason;
  if (i.gender === null || !(GENDERS as readonly string[]).includes(i.gender)) errors.gender = 'required';
  if (i.country === null) errors.country = 'required';
  if (i.nativeLanguage === null) errors.nativeLanguage = 'required';
  if (i.level === null || !LEVEL_SET.includes(i.level)) errors.level = 'required';
  return { ok: Object.keys(errors).length === 0, errors };
}

export const INTERESTS_MIN = 3;

export function validateInterests(interests: readonly string[]): { ok: boolean; count: number } {
  const count = new Set(interests).size;
  return { ok: count >= INTERESTS_MIN, count };
}

/** 비밀번호 입력 중 보여 줄 충족 여부 (규칙 자체는 `validatePassword`). */
export function passwordHints(pw: string): { length: boolean; letter: boolean; digit: boolean } {
  return { length: pw.length >= PASSWORD_MIN, letter: /[A-Za-z]/.test(pw), digit: /\d/.test(pw) };
}

// ── 접근 가드 ──────────────────────────────────────────
const ONBOARDING_PATHS: Record<Exclude<EntryRoute, '/(tabs)'>, readonly string[]> = {
  '/login': ['/login', '/email'],
  '/verify': ['/verify'],
  '/consent': ['/consent'],
  '/profile': ['/profile', '/interests'],
  '/reconsent': ['/reconsent'],
  '/suspended': ['/suspended'],
};
const ALL_GATED = Object.values(ONBOARDING_PATHS).flat();

/** 지금 경로가 이 사용자 상태에서 열려도 되는가. UI 카탈로그(/dev)는 개발용이라 늘 열린다. 서버가 최종 판정 — 이건 화면 흐름용. */
export function isPathAllowed(route: EntryRoute, pathname: string): boolean {
  if (pathname === '/dev' || pathname.startsWith('/dev/')) return true;
  if (route === '/(tabs)') return !ALL_GATED.includes(pathname);
  return ONBOARDING_PATHS[route].includes(pathname);
}
