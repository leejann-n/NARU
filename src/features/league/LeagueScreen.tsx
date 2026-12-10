import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BookOpen, ChevronDown, ChevronLeft, ChevronRight, Mic, Star } from 'lucide-react-native';
import Animated, { LinearTransition, useReducedMotion } from 'react-native-reanimated';
import { DAILY_XP_EVAL_LIMIT, XP } from '@/core/constants';
import type { TKey } from '@/i18n';
import { useSession } from '@/features/auth/session';
import { FLAG } from '@/features/exchange/useExchangeMe';
import { useMe } from '@/features/world/useMe';
import { Badge } from '@/ui/Badge';
import { Card } from '@/ui/Card';
import { EmptyState } from '@/ui/EmptyState';
import { ErrorState } from '@/ui/ErrorState';
import { GradientHeader, GradientPill, GradientScore, GradientShortcut } from '@/ui/GradientHeader';
import { IconButton } from '@/ui/IconButton';
import { PressableScale } from '@/ui/motion';
import { SegmentedTabs } from '@/ui/SegmentedTabs';
import { Skeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';
import { useToast } from '@/ui/Toast';
import { useTheme } from '@/ui/theme';
import { icon, radius, space } from '@/ui/tokens';
import { leagueView, type LeagueEntry, type LeagueMode } from './data';

/** 큰 점수가 바뀌면 숫자가 따라 올라간다(reduce motion이면 바로). */
function useCountUp(target: number): number {
  const reduce = useReducedMotion();
  const [n, setN] = useState(reduce ? target : 0);
  const from = useRef(reduce ? target : 0);
  useEffect(() => {
    if (reduce) return;
    const start = from.current;
    const t0 = Date.now();
    let raf = 0;
    const tick = () => {
      const p = Math.min(1, (Date.now() - t0) / 600);
      const v = Math.round(start + (target - start) * (1 - (1 - p) ** 3));
      setN(v);
      from.current = v;
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, reduce]);
  return reduce ? target : n;
}

/** G-01 ~ G-08 리그: 앱에서 유일하게 그라데이션이 쓰이는 화면. */
export function LeagueScreen() {
  const { t, c } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const reduce = useReducedMotion();
  const { mode: sessionMode } = useSession();
  const me = useMe();
  const [mode, setMode] = useState<LeagueMode>('week');
  const [how, setHow] = useState(false);
  const [failed, setFailed] = useState(false);

  const p = me.profile;
  const view = me.ready && p && me.isUser
    ? leagueView({ id: me.uid, nickname: p.nickname, country: p.country, level: p.level, cohort: p.cohort ?? 'minor', hidden: p.hide_from_league }, mode, me.rev)
    : null;
  const myScore = view?.board.me?.xp ?? 0;
  const shown = useCountUp(myScore);

  const back = <IconButton testID="league-back" onGradient icon={ChevronLeft} label={t('common.back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />;

  if (sessionMode === 'demo') {
    return (
      <View testID="screen-league" style={[styles.root, { backgroundColor: c.paper }]}>
        <GradientHeader title={t('screen.league.title')} leading={back} />
        <EmptyState title={t('screen.league.title')} body={t('league.demoBrowse')} />
      </View>
    );
  }
  if (failed) {
    return (
      <View testID="screen-league" style={[styles.root, { backgroundColor: c.paper }]}>
        <GradientHeader title={t('screen.league.title')} leading={back} />
        <ErrorState title={t('league.error')} onRetry={() => setFailed(false)} />
      </View>
    );
  }
  if (!view) {
    return (
      <View testID="screen-league" style={[styles.root, { backgroundColor: c.paper }]} accessibilityLabel={t('league.loading')}>
        <GradientHeader title={t('screen.league.title')} leading={back} />
        <View style={styles.pad}>
          {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} height={56} />)}
        </View>
      </View>
    );
  }

  const mine = view.board.me;
  const rank = mine?.rank ?? 0;
  const pill = mode === 'all' ? t('league.pill.all', { rank }) : view.board.gapToFirst > 0 ? t('league.pill', { rank, gap: view.board.gapToFirst }) : t('league.pill.first', { rank });
  const kindName = (k: 'record' | 'learn' | 'evaluate') => t(`league.short.${k}` as TKey);
  const tip = (k: 'record' | 'learn' | 'evaluate') => toast.show(t('league.short.tip', { kind: kindName(k), n: view.weekXp[k] }), 'info');
  const rows = view.board.rows;
  const outside = mine && !rows.some((r) => r.isMe) ? mine : null;
  const { KR, JP } = view.country;
  const total = Math.max(1, KR + JP);
  const lead = KR === JP ? t('league.country.tie') : KR > JP ? t('league.country.lead.kr') : t('league.country.lead.jp');

  const row = (r: LeagueEntry & { rank: number; isMe: boolean; onlyMe: boolean }, last: boolean) => (
    <Animated.View
      key={r.id}
      layout={reduce ? undefined : LinearTransition.duration(320)}
      testID={r.isMe ? 'league-row-me' : 'league-row'}
      accessible
      accessibilityLabel={t('league.list', { rank: r.rank, name: r.nickname, score: r.xp })}
      style={[styles.row, !last && { borderBottomColor: c.line, borderBottomWidth: 1 }, r.isMe && { backgroundColor: c.surfaceSunken }]}
    >
      <Text variant="callout" weight={700} color={r.rank <= 3 ? 'ink' : 'inkMuted'} style={styles.rank}>{r.rank}</Text>
      <View style={[styles.avatar, { backgroundColor: c.surfaceSunken, borderColor: c.line }]}>
        <Text variant="caption" weight={700}>{Array.from(r.nickname)[0]}</Text>
      </View>
      <View style={styles.who}>
        <View style={styles.nameLine}>
          <Text variant="callout" numberOfLines={1} style={styles.name}>{FLAG[r.country]} {r.nickname}{r.isMe ? ` ${t('league.me')}` : ''}</Text>
        </View>
        <Text variant="micro" color="inkMuted">{r.onlyMe ? t('league.onlyMe') : t(`profile.level.${r.level === 'advanced' ? 'intermediate_plus' : r.level}` as TKey)}</Text>
      </View>
      <Text variant="callout" weight={700}>{t('league.score', { n: r.xp })}</Text>
    </Animated.View>
  );

  return (
    <View testID="screen-league" style={[styles.root, { backgroundColor: c.paper }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <GradientHeader title={t('screen.league.title')} leading={back} trailing={t('league.daysLeft', { n: view.daysLeft })}>
          <SegmentedTabs
            testID="league-seg"
            onGradient
            value={mode}
            onChange={setMode}
            options={[{ value: 'week', label: t('league.week') }, { value: 'all', label: t('league.all') }]}
          />
          <View testID="league-score"><GradientScore text={t('league.score', { n: shown })} /></View>
          <View testID="league-pill"><GradientPill text={pill} /></View>
          <View style={styles.shortcuts}>
            <GradientShortcut icon={Mic} label={kindName('record')} onPress={() => tip('record')} />
            <GradientShortcut icon={BookOpen} label={kindName('learn')} onPress={() => tip('learn')} />
            <GradientShortcut icon={Star} label={kindName('evaluate')} onPress={() => tip('evaluate')} />
          </View>
        </GradientHeader>

        <View style={styles.pad}>
          {rows.some((r) => r.demo) ? <Text testID="league-demo-note" variant="caption" color="inkMuted">{t('league.allDemo')}</Text> : null}
          {rows.length === 0 ? <EmptyState title={t('league.empty')} /> : (
            <Card style={styles.list} testID="league-list">
              {rows.map((r, i) => row(r, i === rows.length - 1 && !outside))}
              {outside ? row(outside, true) : null}
            </Card>
          )}
          {outside ? <Text variant="caption" color="inkMuted">{t('league.outside', { rank: outside.rank })}</Text> : null}

          <Card testID="country-card" style={styles.country}>
            <View style={styles.nameLine}>
              <Text variant="title2" style={styles.name}>{t('league.country.title')}</Text>
              <Badge kind="demo" label={t('league.country.demo')} />
            </View>
            <View style={styles.countryBar} accessibilityRole="progressbar" accessibilityLabel={`${t('league.country.kr')} ${KR} · ${t('league.country.jp')} ${JP}`}>
              <View style={{ flex: KR / total || 0.0001, backgroundColor: c.ink }} />
              <View style={{ flex: JP / total || 0.0001, backgroundColor: c.line }} />
            </View>
            <View style={styles.nameLine}>
              <Text variant="callout" style={styles.name}>🇰🇷 {t('league.country.kr')} · {t('league.score', { n: KR })}</Text>
              <Text variant="callout">🇯🇵 {t('league.country.jp')} · {t('league.score', { n: JP })}</Text>
            </View>
            <Text variant="caption" color="inkMuted">{lead}</Text>
          </Card>

          {view.friendCount < 5 ? (
            <View style={styles.few}>
              <Text variant="caption" color="inkMuted" style={styles.name}>{t('league.few')}</Text>
              <PressableScale testID="league-find" accessibilityRole="button" accessibilityLabel={t('league.findFriends')} onPress={() => router.push('/exchange')} style={styles.find}>
                <Text variant="caption" weight={700}>{t('league.findFriends')}</Text>
                <ChevronRight size={14} strokeWidth={icon.stroke} color={c.ink} />
              </PressableScale>
            </View>
          ) : null}

          <PressableScale testID="league-how" accessibilityRole="button" accessibilityLabel={t('league.how')} accessibilityState={{ expanded: how }} onPress={() => setHow(!how)} style={styles.find}>
            <Text variant="caption" weight={700}>{t('league.how')}</Text>
            <ChevronDown size={14} strokeWidth={icon.stroke} color={c.ink} style={how ? styles.flip : undefined} />
          </PressableScale>
          {how ? (
            <Card testID="league-how-body" style={styles.how}>
              {([
                ['league.how.daily', XP.daily_recording], ['league.how.mission', XP.mission_complete], ['league.how.spoken', XP.mission_spoken_bonus],
                ['league.how.eval', XP.voice_evaluation], ['league.how.native', XP.native_answer], ['league.how.streak', XP.streak_7],
              ] as const).map(([k, n]) => (
                <View key={k} style={styles.howRow}>
                  <Text variant="body" style={styles.name}>{t(k)}</Text>
                  <Text variant="body" weight={700}>{t('league.pts', { n })}</Text>
                </View>
              ))}
              <Text variant="caption" color="inkMuted">{t('league.how.evalCap', { n: DAILY_XP_EVAL_LIMIT })}</Text>
            </Card>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingBottom: space[14] },
  pad: { padding: space[5], gap: space[4] },
  shortcuts: { flexDirection: 'row', justifyContent: 'center', gap: space[8] },
  list: { padding: 0, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: space[4], minHeight: 60 },
  rank: { width: 24, textAlign: 'center' },
  avatar: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  who: { flex: 1, gap: 2 },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  name: { flexShrink: 1 },
  country: { gap: space[3] },
  countryBar: { flexDirection: 'row', height: 12, borderRadius: radius.pill, overflow: 'hidden' },
  few: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  find: { flexDirection: 'row', alignItems: 'center', gap: space[1], minHeight: 44, alignSelf: 'flex-start' },
  flip: { transform: [{ rotate: '180deg' }] },
  how: { gap: space[3] },
  howRow: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
});
