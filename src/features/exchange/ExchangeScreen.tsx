import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useDemoGuard } from '@/features/demo/DemoGate';
import { useSession } from '@/features/auth/session';
import { Button } from '@/ui/Button';
import { Screen } from '@/ui/Screen';
import { SegmentedTabs } from '@/ui/SegmentedTabs';
import { Skeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';
import { useTheme } from '@/ui/theme';
import { space } from '@/ui/tokens';
import { CommunityTab } from './CommunityTab';
import { FriendsTab } from './FriendsTab';
import { RecommendTab } from './RecommendTab';
import { useExchangeMe } from './useExchangeMe';

type Seg = 'recommend' | 'friends' | 'community';

/** 교류 탭(X-01 ~ X-08): 추천 친구 / 내 친구 / 커뮤니티. */
export function ExchangeScreen() {
  const { t } = useTheme();
  const { mode, profile } = useSession();
  const guard = useDemoGuard();
  const { ready, rev, me } = useExchangeMe();
  const [seg, setSeg] = useState<Seg>('recommend');

  const tabs = (
    <SegmentedTabs
      testID="ex-seg"
      value={seg}
      onChange={setSeg}
      options={[
        { value: 'recommend', label: t('ex.seg.recommend') },
        { value: 'friends', label: t('ex.seg.friends') },
        { value: 'community', label: t('ex.seg.community') },
      ]}
    />
  );

  if (mode !== 'user') {
    // 둘러보기(A-09): 읽기 전용 — 쓰기는 가입 유도 시트로 막힌다.
    return (
      <Screen testID="screen-exchange" title={t('screen.exchange.title')} tabs>
        <View style={styles.stack}>
          <Text testID="ex-demo-note" variant="body" color="inkMuted">{t('ex.demoBrowse')}</Text>
          <Button testID="ex-demo-cta" label={t('ex.demoBrowse.cta')} onPress={() => guard('friend_request')} />
        </View>
      </Screen>
    );
  }
  if (!ready || !me) {
    return (
      <Screen testID="screen-exchange" title={t('screen.exchange.title')} tabs>
        <View style={styles.stack}>
          <Skeleton height={44} />
          <Skeleton height={320} />
        </View>
      </Screen>
    );
  }
  return (
    <Screen testID="screen-exchange" title={t('screen.exchange.title')} tabs>
      {tabs}
      {seg === 'recommend' ? <RecommendTab me={me} rev={rev} /> : null}
      {seg === 'friends' ? <FriendsTab me={me} rev={rev} /> : null}
      {seg === 'community' ? <CommunityTab me={me} status={profile?.status ?? 'active'} rev={rev} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({ stack: { gap: space[3] } });
