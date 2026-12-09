import { ACTIVE_STATUSES, RESTRICTED_BLOCKED_ACTIONS } from './constants';
import type { AccountStatus, Cohort } from './types';

export type Actor = { id: string; cohort: Cohort; status: AccountStatus };
export type InteractContext = {
  /** x가 y를 차단했는가 (방향 있음). canInteract가 양방향으로 본다. */
  isBlocked: (x: string, y: string) => boolean;
};

export function isActiveStatus(status: AccountStatus): boolean {
  return (ACTIVE_STATUSES as readonly string[]).includes(status);
}

/**
 * 상호작용 가능? = 같은 그룹 AND 서로 차단 아님 AND 둘 다 active/restricted (C7).
 * 추천 · 신청 · 채팅 · 평가 · 리그 · 프로필 열람 등 모든 1:1 접점은 반드시 이 함수를 거친다.
 * restricted의 행동 제한은 여기서 판단하지 않는다 → isActionBlockedByStatus.
 */
export function canInteract(a: Actor, b: Actor, ctx: InteractContext): boolean {
  if (a.cohort !== b.cohort) return false;
  if (ctx.isBlocked(a.id, b.id) || ctx.isBlocked(b.id, a.id)) return false;
  return isActiveStatus(a.status) && isActiveStatus(b.status);
}

export type RestrictableAction = (typeof RESTRICTED_BLOCKED_ACTIONS)[number];

/** restricted(M1) · suspended · banned 계정의 행동 제한. 각 쓰기 RPC가 이 규칙으로 거부한다. */
export function isActionBlockedByStatus(status: AccountStatus, action: RestrictableAction): boolean {
  if (status === 'active') return false;
  if (status === 'restricted') return (RESTRICTED_BLOCKED_ACTIONS as readonly string[]).includes(action);
  return true;
}
