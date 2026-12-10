import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, BookOpen, Check, ChevronDown, ChevronRight, ChevronUp, Coins, Flame, Mic, Sparkles, Users, type LucideIcon } from 'lucide-react-native';
import { haptics } from '@/lib/haptics';
import { kstDate } from '@/lib/time';
import { AiBadge } from '@/ui/AiBadge';
import { Badge } from '@/ui/Badge';
import { Card } from '@/ui/Card';
import { ErrorState } from '@/ui/ErrorState';
import { IconButton } from '@/ui/IconButton';
import { FadeUp, PressableScale } from '@/ui/motion';
import { Screen, Section } from '@/ui/Screen';
import { Skeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';
import { useTheme } from '@/ui/theme';
import { icon, radius, space } from '@/ui/tokens';
import { WeekStrip } from '@/ui/WeekStrip';
import { dayNumber, monthDay } from '@/features/world/format';
import { AI_CHARACTERS, SLANG } from '@/features/world/seed';
import { homeSummary } from '@/features/world/store';
import { peopleFor, todayMission, todaySentence, useMe } from '@/features/world/useMe';

/** 홈(H-01 · H-02 · H-03 점): 오늘의 한 문장 · 연속 학습 · 오늘 할 일 · 신조어 · 추천 친구 · AI 캐릭터. */
export function UserHome() {
  const { t, c, locale } = useTheme();
  const router = useRouter();
  const me = useMe();
  const [open, setOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);
  const prevDone = useRef<number | null>(null);

  const s = me.ready ? homeSummary(me.uid, me.rev) : null;
  const done = s?.done ?? 0;
  useEffect(() => {
    if (s === null) return;
    // 오늘 처음 충족한 순간에만 success 햅틱 (화면을 처음 열 때는 울리지 않는다).
    if (prevDone.current !== null && prevDone.current === 0 && done >= 1) haptics.success();
    prevDone.current = done;
  }, [done, s]);

  if (failed) return <Screen testID="screen-home" title={t('screen.home.title')} tabs><ErrorState title={t('home.error')} onRetry={() => setFailed(false)} /></Screen>;
  if (!me.ready || !s || !me.profile) {
    return (
      <Screen testID="screen-home" title={t('screen.home.title')} tabs>
        <View style={styles.stack} accessibilityLabel={t('home.loading')}>
          <Skeleton height={160} />
          <Skeleton height={120} />
          <Skeleton height={96} />
        </View>
      </Screen>
    );
  }

  const profile = me.profile;
  const learning = profile.learning_language;
  const sentence = todaySentence(learning);
  const mission = todayMission(profile.cohort ?? 'minor');
  const meaning = locale === 'ja' ? sentence.meaning_ja || sentence.meaning_ko : sentence.meaning_ko || sentence.meaning_ja;
  const usage = locale === 'ja' ? sentence.usage_ja || sentence.usage_ko : sentence.usage_ko || sentence.usage_ja;
  const missionTitle = locale === 'ja' ? mission.situation_ja : mission.situation_ko;
  const { m, d } = monthDay(kstDate());
  const slang = SLANG.filter((x) => x.language === learning)[dayNumber() % SLANG.filter((x) => x.language === learning).length]!;
  const friend = peopleFor(profile.cohort, profile.native_language)[0];
  const chars = AI_CHARACTERS.filter((a) => profile.cohort !== 'minor' || a.minor_ok);

  return (
    <Screen
      testID="screen-home"
      tabs
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        setTimeout(() => setRefreshing(false), 400);
      }}
    >
      <View style={styles.top}>
        <Text variant="caption" color="inkMuted" accessibilityRole="header" style={styles.flex}>{t('home.date', { m, d })}</Text>
        <View testID="token-pill" accessible accessibilityLabel={t('home.tokens', { n: s.tokens })} style={[styles.pill, { backgroundColor: c.surfaceSunken, borderColor: c.line }]}>
          <Coins size={16} strokeWidth={icon.stroke} color={c.token} />
          <Text variant="callout" weight={700}>{s.tokens}</Text>
        </View>
        <IconButton testID="bell" icon={Bell} label={t('a11y.notifications')} dot={s.unread > 0} onPress={() => router.push('/notifications')} />
      </View>

      <View style={styles.hero}>
        <Text variant="display" lang={sentence.language} testID="home-sentence">{sentence.text}</Text>
        <Text variant="body" color="inkMuted" testID="home-meaning">{meaning}</Text>
        <PressableScale accessibilityRole="button" accessibilityLabel={t('home.meaningToggle')} onPress={() => setOpen((v) => !v)} style={styles.toggle}>
          <Text variant="caption" color="inkMuted">{t('home.meaningToggle')}</Text>
          {open ? <ChevronUp size={14} color={c.inkMuted} /> : <ChevronDown size={14} color={c.inkMuted} />}
        </PressableScale>
        {open ? <Text variant="caption" color="inkMuted">{usage}</Text> : null}
        <PressableScale testID="home-practice" accessibilityRole="button" accessibilityLabel={t('home.practice')} onPress={() => router.push('/daily')} style={[styles.cta, { backgroundColor: c.primaryBg }]}>
          <Mic size={18} strokeWidth={icon.stroke} color={c.primaryFg} />
          <Text variant="callout" weight={700} color="primaryFg">{t('home.practice')}</Text>
        </PressableScale>
      </View>

      <Card large testID="streak-card">
        <View style={styles.rowGap}>
          <Flame size={22} strokeWidth={icon.stroke} color={c.flame} fill={s.perfect ? c.flame : 'none'} />
          <Text variant="title2" testID="streak-days" style={styles.flex}>{t('home.streak', { n: s.streakDays })}</Text>
          <PressableScale testID="home-league" accessibilityRole="button" accessibilityLabel={t('home.league')} onPress={() => router.push('/league')} style={styles.leagueLink}>
            <Text variant="caption" weight={700}>{t('home.league')}</Text>
            <ChevronRight size={14} strokeWidth={icon.stroke} color={c.ink} />
          </PressableScale>
        </View>
        <WeekStrip days={s.week} todayIndex={s.todayIndex} />
        {s.firstDone ? (
          <FadeUp>
            <View testID="first-done" style={[styles.firstDone, { backgroundColor: c.surfaceSunken }]}>
              <Flame size={18} strokeWidth={icon.stroke} color={c.flame} fill={c.flame} />
              <Text variant="callout" weight={700}>{s.perfect ? t('home.perfect') : t('home.firstDone')}</Text>
            </View>
          </FadeUp>
        ) : null}
      </Card>

      <Section title={t('home.tasks', { done: s.done, total: s.total })}>
        <Card style={styles.list}>
          <TaskRow testID="task-daily" icon={Mic} title={t('home.task.daily')} done={s.dailyDone} onPress={() => router.push('/daily')} />
          <TaskRow testID="task-mission" icon={BookOpen} last title={t('home.task.mission', { title: missionTitle })} done={s.missionDone} onPress={() => router.push('/learn')} />
        </Card>
      </Section>

      <PressableScale testID="home-results" accessibilityRole="button" accessibilityLabel={t('home.results')} onPress={() => router.push('/daily/results')} style={[styles.task, { borderColor: c.line, backgroundColor: c.surface }]}>
        <Text variant="callout" style={styles.flex}>{t('home.results')}</Text>
        <ChevronRight size={18} strokeWidth={icon.stroke} color={c.inkMuted} />
      </PressableScale>

      <View style={styles.twoCol}>
        <Card testID="card-slang" style={styles.half} onPress={() => router.push('/learn')} accessibilityLabel={t('home.slang')}>
          <Text variant="caption" color="inkMuted">{t('home.slang')}</Text>
          <Text variant="title2" lang={slang.language}>{slang.term}</Text>
          <Text variant="caption" color="inkMuted" numberOfLines={2}>{locale === 'ja' ? slang.meaning_ja : slang.meaning_ko}</Text>
        </Card>
        <Card testID="card-friends" style={styles.half} onPress={() => router.push('/exchange')} accessibilityLabel={t('home.friends')}>
          <Text variant="caption" color="inkMuted">{t('home.friends')}</Text>
          <View style={styles.rowGap}>
            <Users size={18} color={c.ink} strokeWidth={icon.stroke} />
            <Text variant="title2" numberOfLines={1}>{friend?.nickname ?? t('home.friendsOpen')}</Text>
          </View>
          <View style={styles.rowGap}>
            <Badge kind="demo" label={t('badge.demo')} />
          </View>
        </Card>
      </View>

      <Section title={t('home.ai')}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chars}>
          {chars.map((a) => (
            <PressableScale key={a.id} testID={`ai-${a.id}`} accessibilityRole="button" accessibilityLabel={locale === 'ja' ? a.name_ja : a.name_ko} onPress={() => router.push({ pathname: '/ai/[id]', params: { id: a.id } })} style={styles.char}>
              <View style={[styles.avatar, { backgroundColor: c.surfaceSunken, borderColor: c.line }]}>
                <Sparkles size={22} color={c.ink} strokeWidth={icon.stroke} />
              </View>
              <Text variant="caption" numberOfLines={1}>{locale === 'ja' ? a.name_ja : a.name_ko}</Text>
              <AiBadge kind="character" />
            </PressableScale>
          ))}
        </ScrollView>
      </Section>
    </Screen>
  );
}

function TaskRow({ title, done, onPress, testID, icon: Icon, last }: { title: string; done: boolean; onPress: () => void; testID: string; icon: LucideIcon; last?: boolean }) {
  const { c, t } = useTheme();
  return (
    <PressableScale testID={testID} accessibilityRole="button" accessibilityLabel={done ? `${title}, ${t('home.task.done')}` : title} onPress={onPress} style={[styles.row, !last && { borderBottomWidth: 1, borderBottomColor: c.line }]}>
      <Icon size={20} strokeWidth={icon.stroke} color={done ? c.inkMuted : c.ink} />
      <Text variant="callout" numberOfLines={1} style={styles.flex} color={done ? 'inkMuted' : 'ink'}>{title}</Text>
      <View style={[styles.check, done ? { backgroundColor: c.success, borderColor: c.success } : { borderColor: c.lineStrong }]}>
        {done ? <Check size={14} strokeWidth={3} color={c.primaryFg} /> : null}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space[3] },
  flex: { flex: 1 },
  leagueLink: { flexDirection: 'row', alignItems: 'center', gap: space[1], minHeight: 44, justifyContent: 'flex-end' },
  top: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  pill: { flexDirection: 'row', alignItems: 'center', gap: space[1], paddingHorizontal: space[3], height: 32, borderRadius: radius.pill, borderWidth: 1 },
  hero: { gap: space[3] },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: space[1], alignSelf: 'flex-start' },
  cta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space[2], height: 52, borderRadius: radius.pill, marginTop: space[2] },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  firstDone: { flexDirection: 'row', alignItems: 'center', gap: space[2], padding: space[3], borderRadius: radius.card, marginTop: space[3] },
  list: { padding: 0, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: space[4], minHeight: 60 },
  task: { flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4], borderRadius: radius.card, borderWidth: 1, minHeight: 56 },
  check: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  twoCol: { flexDirection: 'row', gap: space[3] },
  half: { flex: 1, gap: space[2] },
  chars: { gap: space[4] },
  char: { alignItems: 'center', gap: space[1], width: 84 },
  avatar: { width: 56, height: 56, borderRadius: 28, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
