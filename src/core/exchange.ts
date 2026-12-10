// 교류(X-01~09)의 순수 규칙: 채팅 가능 상태 · 신청 상태 · AI 호출 판정. UI · 네트워크 없음.
import { aiUsage } from './limits';
import { canInteract, type Actor, type InteractContext } from './interact';

export type ChatState = 'open' | 'not_friends' | 'read_only';

/**
 * 채팅 상태. 친구가 아니면 보낼 수 없고(X5), 친구여도 지금은 상호작용할 수 없으면(그룹이 달라졌거나 차단·정지) 읽기 전용이다(X-09).
 * 읽기 전용이 되는 이유는 화면에 밝히지 않는다(상대 그룹 · 차단 여부를 알려 주지 않기 위해).
 */
export function chatState(a: Actor, b: Actor, isFriend: boolean, ctx: InteractContext): ChatState {
  if (!isFriend) return 'not_friends';
  return canInteract(a, b, ctx) ? 'open' : 'read_only';
}

/** 신청 한 건의 만료 여부 (X8: 미응답 7일). */
export function isRequestExpired(createdAt: string, now: number, expireDays: number): boolean {
  return now - Date.parse(createdAt) > expireDays * 86_400_000;
}

export type AiCall = { kind: 'chat' | 'correction' | 'translation'; cachedTranslation?: boolean };

/** AI 호출을 허용하고 세어야 하는지(AI4). 캐시된 번역을 다시 보는 건 세지 않고 항상 허용. */
export function judgeAiCall(usedToday: number, call: AiCall): { allowed: boolean; counts: boolean } {
  return aiUsage(usedToday, { cached: call.kind === 'translation' && !!call.cachedTranslation });
}

/** 두 사람의 대화 상자 키(순서 무관). */
export const pairKey = (x: string, y: string): string => (x < y ? `${x}|${y}` : `${y}|${x}`);
