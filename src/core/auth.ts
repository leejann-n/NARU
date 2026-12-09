import { PASSWORD_MIN } from './constants';

export type Validation<R extends string = string> = { ok: true } | { ok: false; reason: R };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmail(email: string): Validation<'invalid_email'> {
  return EMAIL.test(email) ? { ok: true } : { ok: false, reason: 'invalid_email' };
}

/** 8자 이상, 영문 + 숫자 (RULES 4장). */
export function validatePassword(pw: string): Validation<'too_short' | 'needs_letter' | 'needs_digit'> {
  if (pw.length < PASSWORD_MIN) return { ok: false, reason: 'too_short' };
  if (!/[A-Za-z]/.test(pw)) return { ok: false, reason: 'needs_letter' };
  if (!/\d/.test(pw)) return { ok: false, reason: 'needs_digit' };
  return { ok: true };
}
