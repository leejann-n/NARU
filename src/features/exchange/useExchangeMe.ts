import { useMemo } from 'react';
import { useMe } from '@/features/world/useMe';
import type { Me } from '@/features/world/social';

/** 로그인한 사용자를 교류 모듈이 쓰는 모양으로. 나이 · 성별은 넣지 않는다(X2). */
export function useExchangeMe(): { ready: boolean; rev: number; me: Me | null; isUser: boolean } {
  const m = useMe();
  const p = m.profile;
  const me = useMemo<Me | null>(
    () => (p && m.isUser ? { id: p.id, nickname: p.nickname, native: p.native_language, learning: p.learning_language, cohort: p.cohort ?? 'minor', interests: p.interests ?? [], canTeach: p.can_teach } : null),
    [p, m.isUser],
  );
  return { ready: m.ready, rev: m.rev, me, isUser: m.isUser };
}

export const FLAG = { kr: '🇰🇷', jp: '🇯🇵' } as const;
