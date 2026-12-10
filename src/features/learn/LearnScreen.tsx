import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Sparkles } from 'lucide-react-native';
import { INTEREST_IDS } from '@/features/auth/catalog';
import { useSession } from '@/features/auth/session';
import { CATEGORIES, isDone, visibleMissions, type Category, type MissionSeed } from '@/features/world/learn';
import { todayMission, useMe } from '@/features/world/useMe';
import type { TKey } from '@/i18n';
import { Card } from '@/ui/Card';
import { Chip } from '@/ui/Chip';
import { EmptyState } from '@/ui/EmptyState';
import { ListRow } from '@/ui/ListRow';
import { Screen, Section } from '@/ui/Screen';
import { SegmentedTabs } from '@/ui/SegmentedTabs';
import { Skeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';
import { useTheme } from '@/ui/theme';
import { space } from '@/ui/tokens';

type Seg = 'recommend' | 'situation' | 'interest';
void INTEREST_IDS;

/** 관심사 id → 상황 카테고리 */
const INTEREST_TO_CATEGORY: Record<string, Category> = { travel: 'travel', food: 'food', game: 'game', fashion: 'fashion', anime: 'anime', drama: 'friends', music: 'friends', movie: 'friends' };

/** L-01 · L-02 학습 탭: 추천 / 상황별 / 관심사, 카테고리 칩, 미션 목록. */
export function LearnScreen() {
  const { t, c, locale } = useTheme();
  const router = useRouter();
  const { mode } = useSession();
  const me = useMe();
  const [seg, setSeg] = useState<Seg>('recommend');
  const [cat, setCat] = useState<Category | 'all'>('all');

  const cohort = me.profile?.cohort ?? 'minor';
  const user = mode === 'user';
  if (user && !me.ready) {
    return <Screen testID="screen-learn" title={t('screen.learn.title')} tabs><View style={styles.stack}><Skeleton height={48} /><Skeleton height={64} /><Skeleton height={64} /></View></Screen>;
  }
  const title = (m: MissionSeed) => (locale === 'ja' ? m.situation_ja : m.situation_ko);
  const done = (m: MissionSeed) => (user && me.uid ? isDone(me.uid, m.id) : false);
  void me.rev;

  const interests = me.profile?.interests ?? [];
  const wanted = new Set(interests.map((i) => INTEREST_TO_CATEGORY[i]).filter(Boolean));
  const all = visibleMissions(cohort);
  const list =
    seg === 'situation' ? visibleMissions(cohort, cat) : seg === 'interest' ? all.filter((m) => wanted.has(m.category as Category)) : all.filter((m) => m.id !== todayMission(cohort).id).slice(0, 4);
  const today = todayMission(cohort);

  return (
    <Screen testID="screen-learn" title={t('screen.learn.title')} tabs>
      <SegmentedTabs
        testID="learn-seg"
        value={seg}
        onChange={setSeg}
        options={[
          { value: 'recommend', label: t('learn.seg.recommend') },
          { value: 'situation', label: t('learn.seg.situation') },
          { value: 'interest', label: t('learn.seg.interest') },
        ]}
      />

      {seg === 'recommend' ? (
        <Card large testID="learn-today" onPress={() => router.push({ pathname: '/mission/[id]', params: { id: today.id } })} accessibilityLabel={t('learn.today')}>
          <Text variant="caption" color="inkMuted">{t('learn.today')}</Text>
          <Text variant="title2">{title(today)}</Text>
        </Card>
      ) : null}

      {seg === 'situation' ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip testID="cat-all" label={t('learn.cat.all')} selected={cat === 'all'} onPress={() => setCat('all')} />
          {CATEGORIES.map((c) => (
            <Chip key={c} testID={`cat-${c}`} label={t(`learn.cat.${c}` as TKey)} selected={cat === c} onPress={() => setCat(c)} />
          ))}
        </ScrollView>
      ) : null}

      <View testID="mission-list">
        {list.length === 0 ? (
          <EmptyState testID="learn-empty" title={seg === 'interest' ? t('learn.interestEmpty') : t('learn.empty')} body={t('learn.emptyBody')} />
        ) : (
          list.map((m, i) => (
            <ListRow key={m.id} testID={`mission-${m.id}`} title={title(m)} chevron={!done(m)} done={done(m)} last={i === list.length - 1} onPress={() => router.push({ pathname: '/mission/[id]', params: { id: m.id } })} />
          ))
        )}
      </View>

      <Section>
        <Card testID="learn-slang" onPress={() => router.push('/slang')} accessibilityLabel={t('learn.slang')}>
          <View style={styles.row}>
            <Sparkles size={20} color={c.ink} />
            <View style={styles.flex}>
              <Text variant="callout" weight={700}>{t('learn.slang')}</Text>
              <Text variant="caption" color="inkMuted">{t('learn.slangBody')}</Text>
            </View>
          </View>
        </Card>
        <Card testID="learn-need-answer" onPress={() => router.push({ pathname: '/mission/[id]', params: { id: all[1]?.id ?? today.id, native: '1' } })} accessibilityLabel={t('learn.needAnswer')}>
          <Text variant="callout" weight={700}>{t('learn.needAnswer')}</Text>
          <Text variant="caption" color="inkMuted">{t('learn.needAnswerBody')}</Text>
        </Card>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space[3] },
  chips: { gap: space[2] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  flex: { flex: 1 },
});
