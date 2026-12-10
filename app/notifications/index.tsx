import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Award, BellRing, Heart, ShieldAlert, Smile, UserCheck, UserPlus, type LucideIcon } from 'lucide-react-native';
import { useSession } from '@/features/auth/session';
import { relativeTime } from '@/features/world/format';
import { listNotifications, markRead } from '@/features/world/store';
import { useMe } from '@/features/world/useMe';
import type { NotificationKind } from '@/core/notify';
import type { TKey } from '@/i18n';
import { EmptyState } from '@/ui/EmptyState';
import { ErrorState } from '@/ui/ErrorState';
import { Screen } from '@/ui/Screen';
import { Skeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';
import { TopBar } from '@/ui/TopBar';
import { Button } from '@/ui/Button';
import { useTheme } from '@/ui/theme';
import { icon, radius, space } from '@/ui/tokens';
import { PressableScale } from '@/ui/motion';

const ICONS: Record<NotificationKind, LucideIcon> = {
  evaluation_received: Award,
  thanked: Smile,
  helpful: Heart,
  friend_request: UserPlus,
  friend_accepted: UserCheck,
  moderation_notice: ShieldAlert,
  appeal_result: BellRing,
};

/** H-03 인앱 알림: 본인 것만. 열면 읽음 처리 · 스켈레톤 · 빈 상태 · 오류 상태. 푸시는 없다. */
export default function Notifications() {
  const { t, c } = useTheme();
  const router = useRouter();
  const { mode } = useSession();
  const me = useMe();

  const body = (() => {
    if (mode !== 'user') return <EmptyState title={t('notif.empty.title')} body={t('notif.empty.body')} />;
    if (!me.ready) {
      return (
        <View style={styles.stack} accessibilityLabel={t('notif.loading')}>
          <Skeleton height={64} />
          <Skeleton height={64} />
          <Skeleton height={64} />
        </View>
      );
    }
    let list;
    try {
      list = listNotifications(me.uid, me.rev);
    } catch {
      return <ErrorState title={t('notif.error')} onRetry={() => router.replace('/notifications')} />;
    }
    if (list.length === 0) return <EmptyState testID="notif-empty" title={t('notif.empty.title')} body={t('notif.empty.body')} />;
    const unread = list.some((n) => !n.readAt);
    return (
      <View style={styles.stack} testID="notif-list">
        {unread ? <Button testID="notif-mark-all" variant="secondary" label={t('notif.markAll')} onPress={() => markRead(me.uid)} /> : null}
        {list.map((n) => {
          const Icon = ICONS[n.kind];
          const text = t(`notif.${n.kind}` as TKey, n.params);
          return (
            <PressableScale
              key={n.id}
              testID={`notif-${n.kind}`}
              accessibilityRole="button"
              accessibilityLabel={`${n.readAt ? '' : `${t('notif.unread')}, `}${text}`}
              onPress={() => markRead(me.uid, [n.id])}
              style={[styles.row, { borderColor: c.line, backgroundColor: c.surface }]}
            >
              <View style={[styles.iconWrap, { backgroundColor: c.surfaceSunken }]}>
                <Icon size={icon.size - 4} strokeWidth={icon.stroke} color={c.ink} />
              </View>
              <View style={styles.texts}>
                <Text variant="callout" weight={n.readAt ? 500 : 700}>{text}</Text>
                <Text variant="caption" color="inkMuted">{relativeTime(n.createdAt, t)}</Text>
              </View>
              {n.readAt ? null : <View testID="unread-dot" style={[styles.dot, { backgroundColor: c.danger }]} />}
            </PressableScale>
          );
        })}
      </View>
    );
  })();

  return (
    <Screen testID="screen-notifications" title={t('screen.notifications.title')}>
      <TopBar onBack={() => router.back()} />
      {body}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space[3] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4], borderRadius: radius.card, borderWidth: 1 },
  iconWrap: { width: 40, height: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1, gap: 2 },
  dot: { width: 9, height: 9, borderRadius: 5 },
});
