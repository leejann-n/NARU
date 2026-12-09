import { NICKNAME_BANNED_WORDS, NICKNAME_MAX, NICKNAME_MIN } from './constants';
import type { Validation } from './auth';
import type { Country, Language } from './types';

const ALLOWED = /^[\p{Script=Hangul}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}ー A-Za-z0-9_]+$/u;

/** 중복 비교용 키 — SQL `lower(nickname)`과 같다 (C10). */
export function nicknameKey(nickname: string): string {
  return nickname.toLowerCase();
}

export function validateNickname(nickname: string): Validation<'too_short' | 'too_long' | 'bad_chars' | 'banned'> {
  const len = Array.from(nickname).length;
  if (len < NICKNAME_MIN) return { ok: false, reason: 'too_short' };
  if (len > NICKNAME_MAX) return { ok: false, reason: 'too_long' };
  if (nickname.includes(' ') || !ALLOWED.test(nickname)) return { ok: false, reason: 'bad_chars' };
  const key = nicknameKey(nickname);
  if (NICKNAME_BANNED_WORDS.some((w) => key.includes(w))) return { ok: false, reason: 'banned' };
  return { ok: true };
}

export function isNicknameTaken(nickname: string, existing: readonly string[]): boolean {
  const key = nicknameKey(nickname);
  return existing.some((e) => nicknameKey(e) === key);
}

/** 모국어 기본값 = 국적의 언어 (바꿀 수 있음, C9). */
export function defaultNativeLanguage(country: Country): Language {
  return country === 'KR' ? 'ko' : 'ja';
}

/** 배우는 언어 = 모국어의 반대, 선택 불가 (C9). */
export function learningLanguageFor(native: Language): Language {
  return native === 'ko' ? 'ja' : 'ko';
}
