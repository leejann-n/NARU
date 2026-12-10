import { useEffect, useRef } from 'react';
import { useSession } from '@/features/auth/session';
import type { TKey } from '@/i18n';
import { useToast } from '@/ui/Toast';
import { useTheme } from '@/ui/theme';
import { MatchModal } from '@/features/exchange/MatchModal';
import { processPendingEvaluations } from './recordings';
import { processSocial } from './social';
import { listNotifications, loadWorld, subscribe } from './store';

/** 모의 세상의 "살아 있는 느낌": 1초마다 데모 원어민의 늦은 반응을 처리하고, 새 알림이 오면 토스트로 알린다. */
export function WorldWatcher() {
  const { profile, mode } = useSession();
  const { t } = useTheme();
  const toast = useToast();
  const seen = useRef<Set<string> | null>(null);
  const uid = mode === 'user' ? profile?.id : undefined;
  const cohort = profile?.cohort ?? 'minor';
  const native = profile?.native_language;
  const learning = profile?.learning_language;
  const interests = profile?.interests;

  useEffect(() => {
    if (!uid) return;
    seen.current = null;
    void loadWorld().then(() => {
      seen.current = new Set(listNotifications(uid).map((n) => n.id));
    });
    const check = () => {
      if (!seen.current) return;
      for (const n of listNotifications(uid)) {
        if (seen.current.has(n.id)) continue;
        seen.current.add(n.id);
        toast.show(t(`notif.${n.kind}` as TKey, n.params), 'info');
      }
    };
    const off = subscribe(check);
    const timer = setInterval(() => {
      if (!seen.current) return;
      processPendingEvaluations(uid, cohort);
      if (native && learning) processSocial({ id: uid, native, learning, cohort, interests: interests ?? [] });   // 데모 친구의 수락 · 답장 · 원어민 답변
    }, 1000);
    return () => {
      off();
      clearInterval(timer);
    };
  }, [uid, cohort, native, learning, interests, toast, t]);

  return uid ? <MatchModal /> : null;
}
