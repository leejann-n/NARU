import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bookmark, Flame, Settings, Star, TrendingUp } from 'lucide-react-native';
import { useSession } from '@/features/auth/session';
import { relativeTime } from '@/features/world/format';
import { savedExpressions } from '@/features/world/learn';
import { myRecordings } from '@/features/world/recordings';
import { homeSummary, learnState, userState, type LedgerEntry } from '@/features/world/store';
import { useMe } from '@/features/world/useMe';
import type { TKey } from '@/i18n';
import { Accordion } from '@/ui/Accordion';
import { Badge } from '@/ui/Badge';
import { EmptyState } from '@/ui/EmptyState';
import { IconButton } from '@/ui/IconButton';
import { ListRow } from '@/ui/ListRow';
import { Screen } from '@/ui/Screen';
import { SegmentedTabs } from '@/ui/SegmentedTabs';
import { Skeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';
import { useTheme } from '@/ui/theme';
import { radius, space } from '@/ui/tokens';

type Cur = 'token' | 'xp' | 'rp';
const REASONS = ['daily', 'mission', 'native-answer', 'streak7', 'signup', 'helpful', 'thanked'];
const reasonKey = (r: string): TKey => (r === 'pool' ? 'reason.eval' : REASONS.includes(r) ? (`reason.${r}` as TKey) : 'reason.other');

/** R-01 · R-02 마이: 프로필 · 통계 3칸 · 학습 기록 · 내가 도운 학습 · 토큰(내역) · 저장한 표현. */
export default function My() {
  const { t, c } = useTheme();
  const router = useRouter();
  const { mode } = useSession();
  const me = useMe();
  const [cur, setCur] = useState<Cur>('token');
  const settings = <IconButton testID="my-settings" icon={Settings} label={t('my.settings')} onPress={() => router.push('/settings')} />;

  if (mode !== 'user' || !me.profile) {
    return (
      <Screen testID="screen-my" title={t('screen.my.title')} tabs headerRight={settings}>
        {mode === 'user' ? <Skeleton height={120} /> : <EmptyState title={t('screen.my.title')} body={t('settings.demoNote')} />}
      </Screen>
    );
  }
  if (!me.ready) return <Screen testID="screen-my" title={t('screen.my.title')} tabs headerRight={settings}><Skeleton height={120} /></Screen>;

  const p = me.profile;
  const u = userState(me.uid);
  const s = homeSummary(me.uid, me.rev);
  const l = learnState(me.uid);
  void me.rev;
  const recs = myRecordings(me.uid, me.rev);
  const saved = savedExpressions(me.uid);
  const doneCount = u.dailyDone.length + Object.keys(l.done).length;
  const helpedCount = (ledgerOf(u.ledger, 'pool').length) + l.nativeAnswered.length;
  const gotHelp = recs.reduce((n, r) => n + r.evaluations.length, 0);
  const recent = (u.ledger ?? []).slice(0, 3);
  const entries = (u.ledger ?? []).filter((e) => e.currency === cur);

  return (
    <Screen testID="screen-my" title={t('screen.my.title')} tabs headerRight={settings}>
      <View style={styles.profile}>
        <View style={[styles.avatar, { backgroundColor: c.surfaceSunken, borderColor: c.line }]}>
          <Text variant="title2">{Array.from(p.nickname)[0]}</Text>
        </View>
        <View style={styles.flex}>
          <Text variant="title2" testID="my-hello">{p.nickname}</Text>
          <View style={styles.row}>
            <Badge kind="flag" label={p.country === 'kr' ? 'KR' : 'JP'} />
            <Badge kind="level" label={t(`profile.level.${p.level}` as TKey)} />
            <Text variant="caption" color="inkMuted" testID="my-rp">{t('my.rp', { n: u.rp })}</Text>
          </View>
        </View>
      </View>

      <View style={styles.stats}>
        <Stat testID="stat-streak" icon={Flame} value={s.streakDays} label={t('my.stat.streak')} />
        <Stat testID="stat-done" icon={TrendingUp} value={doneCount} label={t('my.stat.done')} />
        <Stat testID="stat-help" icon={Star} value={gotHelp} label={t('my.stat.help')} />
      </View>

      <View style={styles.recent}>
        <Text variant="title2" accessibilityRole="header">{t('my.recent')}</Text>
        {recent.length === 0 ? <Text variant="caption" color="inkMuted" testID="my-recent-empty">{t('my.recent.empty')}</Text> : (
          <View testID="my-recent">
            {recent.map((e, i) => (
              <ListRow key={e.id} title={t(reasonKey(e.reason))} subtitle={relativeTime(e.at, t)} value={`${e.amount > 0 ? '+' : ''}${e.amount} ${e.currency.toUpperCase()}`} last={i === recent.length - 1} />
            ))}
          </View>
        )}
      </View>

      <View>
        <Accordion testID="acc-history" defaultOpen title={t('my.history')}>
          {doneCount === 0 ? <Text variant="caption" color="inkMuted">{t('my.history.empty')}</Text> : (
            <View>
              {u.dailyDone.slice(-5).reverse().map((d) => <ListRow key={d} title={t('reason.daily')} value={d} />)}
              {Object.keys(l.done).map((id) => <ListRow key={id} title={t('reason.mission')} value={l.done[id] === 'speak' ? t('mission.speak') : t('mission.write')} />)}
            </View>
          )}
        </Accordion>
        <Accordion testID="acc-helped" title={t('my.helped', { n: helpedCount })}>
          {helpedCount === 0 ? <Text variant="caption" color="inkMuted">{t('my.helped.empty')}</Text> : (
            <View>
              {ledgerOf(u.ledger, 'pool').map((e) => <ListRow key={e.id} title={t('reason.eval')} value={relativeTime(e.at, t)} />)}
              {l.nativeAnswered.map((id) => <ListRow key={id} title={t('reason.native-answer')} />)}
            </View>
          )}
        </Accordion>
        <Accordion testID="acc-tokens" title={t('my.tokens')}>
          <View style={styles.pillRow}>
            <View testID="my-token-balance" accessible accessibilityLabel={t('home.tokens', { n: u.tokens })} style={[styles.pill, { backgroundColor: c.surfaceSunken, borderColor: c.line }]}>
              <Text variant="callout" weight={700}>{u.tokens}</Text>
            </View>
          </View>
          <Text variant="caption" color="inkMuted" testID="token-note">{t('my.tokenNote')}</Text>
          <SegmentedTabs
            testID="ledger-tabs"
            value={cur}
            onChange={setCur}
            options={[
              { value: 'token', label: t('my.ledger.token') },
              { value: 'xp', label: t('my.ledger.xp') },
              { value: 'rp', label: t('my.ledger.rp') },
            ]}
          />
          {entries.length === 0 ? <Text variant="caption" color="inkMuted">{t('my.ledger.empty')}</Text> : (
            <View testID="ledger-list">
              {entries.map((e, i) => (
                <ListRow key={e.id} title={t(reasonKey(e.reason))} subtitle={dateGroup(e, t)} value={`${e.amount > 0 ? '+' : ''}${e.amount} ${e.currency.toUpperCase()}`} last={i === entries.length - 1} />
              ))}
            </View>
          )}
        </Accordion>
        <Accordion testID="acc-saved" title={t('my.savedN', { n: saved.missions.length + saved.slang.length })}>
          <ListRow testID="my-saved" icon={Bookmark} title={t('my.saved')} chevron onPress={() => router.push('/saved')} last />
        </Accordion>
      </View>
    </Screen>
  );
}

const ledgerOf = (l: LedgerEntry[] | undefined, reason: string) => (l ?? []).filter((e) => e.reason === reason);
const dateGroup = (e: LedgerEntry, t: (k: TKey, p?: Record<string, string | number>) => string) => relativeTime(e.at, t);

function Stat({ icon: Icon, value, label, testID }: { icon: typeof Flame; value: number; label: string; testID: string }) {
  const { c } = useTheme();
  return (
    <View testID={testID} accessible accessibilityLabel={`${label} ${value}`} style={[styles.stat, { borderColor: c.line, backgroundColor: c.surface }]}>
      <Icon size={18} color={testID === 'stat-streak' ? c.flame : c.ink} />
      <Text variant="title1">{value}</Text>
      <Text variant="caption" color="inkMuted">{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  recent: { gap: space[2] },
  flex: { flex: 1, gap: space[1] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[2], flexWrap: 'wrap' },
  profile: { flexDirection: 'row', alignItems: 'center', gap: space[4] },
  avatar: { width: 56, height: 56, borderRadius: 28, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  stats: { flexDirection: 'row', gap: space[3] },
  stat: { flex: 1, alignItems: 'center', gap: space[1], padding: space[4], borderRadius: radius.card, borderWidth: 1 },
  pillRow: { flexDirection: 'row' },
  pill: { paddingHorizontal: space[4], height: 36, borderRadius: radius.pill, borderWidth: 1, justifyContent: 'center' },
});
