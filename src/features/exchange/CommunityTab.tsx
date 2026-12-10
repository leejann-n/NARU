import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronDown, ChevronUp, Mic, TrendingUp } from 'lucide-react-native';
import { nativeAnswered, visibleMissions } from '@/features/world/learn';
import { evaluationPool } from '@/features/world/recordings';
import { questionsFor, type Me } from '@/features/world/social';
import { todaySentence } from '@/features/world/useMe';
import { ListRow } from '@/ui/ListRow';
import { PressableScale } from '@/ui/motion';
import { Section } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { useTheme } from '@/ui/theme';
import { space } from '@/ui/tokens';
import { FLAG } from './useExchangeMe';

const SHOWN = 3;

/** X-08 커뮤니티: 평가할 녹음 · 답변이 필요한 상황 · 요즘 현지인은. 같은 그룹 · 같은 언어만. */
export function CommunityTab({ me, status, rev }: { me: Me; status: 'active' | 'restricted' | 'suspended' | 'banned'; rev: number }) {
  const { t, c, locale } = useTheme();
  const router = useRouter();
  const [more, setMore] = useState(false);

  const pool = evaluationPool(me.id, { id: me.id, nativeLanguage: me.native, cohort: me.cohort, status }, (l) => todaySentence(l).text, rev);
  // 답변이 필요한 상황: 내 모국어로 답할 수 있는 질문(같은 그룹) + 아직 답하지 않은 상황 미션
  const asked = questionsFor(me.cohort, rev, me.id).filter((q) => q.language === me.native && q.ownerId !== me.id);
  const needs = [
    ...asked.map((q) => ({ key: q.id, title: q.text, to: { pathname: '/question/[id]', params: { id: q.id } } as const })),
    ...visibleMissions(me.cohort)
      .filter((m) => !nativeAnswered(me.id, m.id))
      .map((m) => ({ key: m.id, title: locale === 'ja' ? m.situation_ja : m.situation_ko, to: { pathname: '/mission/[id]', params: { id: m.id } } as const })),
  ];
  const mine = questionsFor(me.cohort, rev).filter((q) => q.ownerId === me.id);
  const shown = more ? needs : needs.slice(0, SHOWN);

  return (
    <View style={styles.stack}>
      <Section>
        <View style={styles.head}>
          <Text variant="title2" accessibilityRole="header">{t('com.evaluate')}</Text>
          <Text testID="com-eval-count" variant="callout" color="dangerText" accessibilityLabel={t('badge.count', { n: pool.length })}>{pool.length}</Text>
        </View>
        <Text variant="caption" color="inkMuted">{t('com.evaluate.info')}</Text>
        {pool.length === 0 ? (
          <Text testID="com-eval-empty" variant="body" color="inkMuted">{t('com.evaluate.empty')}</Text>
        ) : (
          <View testID="com-eval-list">
            {pool.slice(0, SHOWN).map((it, i, arr) => (
              <ListRow key={it.id} testID="com-eval-item" icon={Mic} title={it.sentence} subtitle={`${FLAG[it.person.country]} ${it.person.nickname}`} last={i === arr.length - 1} onPress={() => router.push('/evaluate')} />
            ))}
          </View>
        )}
      </Section>

      {mine.length ? (
        <Section title={t('com.question')}>
          <View testID="com-my-questions">
            {mine.map((q, i) => (
              <ListRow key={q.id} testID="com-my-question" title={q.text} value={String(q.answers.length)} last={i === mine.length - 1} onPress={() => router.push({ pathname: '/question/[id]', params: { id: q.id } })} />
            ))}
          </View>
        </Section>
      ) : null}

      <Section title={t('com.needs')}>
        {needs.length === 0 ? (
          <Text variant="body" color="inkMuted">{t('com.needs.empty')}</Text>
        ) : (
          <View testID="com-needs">
            {shown.map((n, i) => (
              <ListRow key={n.key} testID="com-need" title={n.title} last={i === shown.length - 1 && needs.length <= SHOWN} onPress={() => router.push(n.to)} />
            ))}
            {needs.length > SHOWN ? (
              <PressableScale testID="com-more" accessibilityRole="button" accessibilityLabel={more ? t('com.less') : t('com.more')} haptic={false} onPress={() => setMore(!more)} style={styles.more}>
                <Text variant="callout">{more ? t('com.less') : t('com.more')}</Text>
                {more ? <ChevronUp size={18} color={c.inkMuted} /> : <ChevronDown size={18} color={c.inkMuted} />}
              </PressableScale>
            ) : null}
          </View>
        )}
      </Section>

      <ListRow testID="com-trend" icon={TrendingUp} title={t('com.trend')} last onPress={() => router.push('/slang')} />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space[6] },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  more: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 },
});
