import {
  DAILY_TOKEN_EARN_CAP, DAILY_XP_EVAL_LIMIT, STREAK_REWARD_INTERVAL_DAYS,
  type CURRENCIES,
} from './constants';
import type { AccountStatus, DateString } from './types';

export type Currency = (typeof CURRENCIES)[number];

// ── 보상 키 (R1) ─ (user_id, currency, reason, target_id)는 한 번만 ──
export function validateTargetId(targetId: string): boolean {
  return targetId.trim().length > 0;
}

function assertTargetId(targetId: string): string {
  if (!validateTargetId(targetId)) throw new Error('target_id는 비어 있을 수 없습니다 (R1)');
  return targetId;
}

export const signupTargetId = (): string => 'signup';

/** '<보낸 사람>:<대상>' (감사 · 도움이 됐어요). */
export function pairTargetId(fromId: string, toId: string): string {
  return `${assertTargetId(fromId)}:${assertTargetId(toId)}`;
}

export function streakRewardDue(streakDays: number): boolean {
  return streakDays > 0 && streakDays % STREAK_REWARD_INTERVAL_DAYS === 0;
}

/** 'streak7:<연속 시작 날짜>:<n>' (n = 연속 일수 ÷ 7). 7의 배수가 아니면 null. */
export function streak7TargetId(startDate: DateString, streakDays: number): string | null {
  if (!streakRewardDue(streakDays)) return null;
  return `streak7:${assertTargetId(startDate)}:${streakDays / STREAK_REWARD_INTERVAL_DAYS}`;
}

export function rewardKey(k: { userId: string; currency: Currency; reason: string; targetId: string }): string {
  return [assertTargetId(k.userId), k.currency, assertTargetId(k.reason), assertTargetId(k.targetId)].join('|');
}

// ── 지급 · 차감 판정 ──
export type GrantOutcome = 'granted' | 'capped' | 'duplicate' | 'rejected_account' | 'insufficient';
export type GrantInput = {
  key: string;
  existingKeys: ReadonlySet<string>;
  currency: Currency;
  amount: number; // 양수 지급, 음수 차감
  status: AccountStatus;
  /** 오늘 이미 획득한 토큰 (KST 하루) */
  earnedTodayTokens: number;
  balance: number;
};

/**
 * grant_reward의 순수 판정판. 순서: 계정 상태(R6) → 중복(R1) → 차감 잔액(R3 · R4) → 토큰 일일 상한(R2).
 * applied = 실제로 원장에 반영할 값.
 */
export function decideGrant(i: GrantInput): { outcome: GrantOutcome; applied: number } {
  if (i.status === 'suspended' || i.status === 'banned') return { outcome: 'rejected_account', applied: 0 };
  if (i.existingKeys.has(i.key)) return { outcome: 'duplicate', applied: 0 };
  if (i.amount < 0) {
    // 잔액 부족(R3 · R4)은 토큰에만 적용한다. RP 감점(−10)은 RP가 모자라도 전액 반영한다(ADR-016).
    return i.currency === 'token' && i.balance + i.amount < 0 ? { outcome: 'insufficient', applied: 0 } : { outcome: 'granted', applied: i.amount };
  }
  if (i.currency === 'token') {
    const remaining = Math.max(0, DAILY_TOKEN_EARN_CAP - i.earnedTodayTokens);
    const applied = Math.min(i.amount, remaining);
    return { outcome: applied < i.amount ? 'capped' : 'granted', applied };
  }
  return { outcome: 'granted', applied: i.amount };
}

/** 평가로 얻는 XP는 하루 20건까지 (오늘 이미 받은 건수 기준). */
export function evalXpAllowed(evalXpCountToday: number): boolean {
  return evalXpCountToday < DAILY_XP_EVAL_LIMIT;
}
