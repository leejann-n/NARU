import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { FLAG } from '@/features/exchange/useExchangeMe';
import { blockedBy, unblockUser } from '@/features/world/social';
import { useMe } from '@/features/world/useMe';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { EmptyState } from '@/ui/EmptyState';
import { Screen } from '@/ui/Screen';
import { Skeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';
import { useToast } from '@/ui/Toast';
import { useTheme } from '@/ui/theme';
import { space } from '@/ui/tokens';

/** S-03 차단 목록: 내가 차단한 사람과 해제. 해제해도 상대 프로필은 그대로 숨은 채로 있다가 새 추천에 다시 나올 수 있다. */
export default function Blocked() {
  const { t } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const me = useMe();
  const list = me.ready ? blockedBy(me.uid, me.rev) : null;
  return (
    <Screen testID="screen-blocked" onBack={() => router.back()} title={t('blocked.title')}>
      {!list ? (
        <View style={styles.stack}><Skeleton height={64} /><Skeleton height={64} /></View>
      ) : list.length === 0 ? (
        <EmptyState testID="blocked-empty" title={t('blocked.empty')} />
      ) : (
        <View style={styles.stack}>
          {list.map((p) => (
            <Card key={p.id} testID="blocked-row" style={styles.row}>
              <Text variant="callout" style={styles.flex}>{FLAG[p.country]} {p.nickname}</Text>
              <Button testID={`unblock-${p.id}`} variant="secondary" label={t('blocked.unblock')} onPress={() => { unblockUser(me.uid, p.id); toast.show(t('blocked.unblocked'), 'success'); }} />
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space[3] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  flex: { flex: 1 },
});
