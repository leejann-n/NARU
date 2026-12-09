import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Bell, BookOpen, ChevronLeft, FileCheck, Mic, Settings, ShieldOff, Star } from 'lucide-react-native';
import { Accordion } from '@/ui/Accordion';
import { AiContent } from '@/ui/AiContent';
import { asAi } from '@/ui/aiText';
import { AudioPlayer } from '@/ui/AudioPlayer';
import { Badge } from '@/ui/Badge';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Chip } from '@/ui/Chip';
import { ConsentRow } from '@/ui/ConsentRow';
import { EmptyState } from '@/ui/EmptyState';
import { ErrorState } from '@/ui/ErrorState';
import { GradientHeader, GradientPill, GradientScore, GradientShortcut } from '@/ui/GradientHeader';
import { IconButton } from '@/ui/IconButton';
import { ListRow } from '@/ui/ListRow';
import { LockedCard } from '@/ui/LockedCard';
import { ProfileCard } from '@/ui/ProfileCard';
import { RecordButton } from '@/ui/RecordButton';
import { Screen, Section } from '@/ui/Screen';
import { ScoreBars } from '@/ui/ScoreBars';
import { ScoreSelector } from '@/ui/ScoreSelector';
import { SegmentedTabs } from '@/ui/SegmentedTabs';
import { Sheet } from '@/ui/Sheet';
import { Skeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';
import { useToast } from '@/ui/Toast';
import { useTheme } from '@/ui/theme';
import type { DayState } from '@/ui/WeekStrip';
import { WeekStrip } from '@/ui/WeekStrip';
import { radius, space, type ThemeMode, type UiLocale } from '@/ui/tokens';

const WEEK: DayState[] = ['done', 'done', 'today', 'none', 'none', 'none', 'none'];

/** /dev/ui — 모든 컴포넌트 카탈로그. 라이트 · 다크 · 일본어를 위에서 바꿔 본다. */
export default function UiCatalog() {
  const { t, mode, setMode, locale, setLocale } = useTheme();
  const toast = useToast();
  const [seg, setSeg] = useState<'week' | 'all'>('week');
  const [chips, setChips] = useState<string[]>(['a']);
  const [score, setScore] = useState<number | null>(4);
  const [recording, setRecording] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [consent, setConsent] = useState({ all: false, terms: true, marketing: false });
  const [sheet, setSheet] = useState(false);
  const [leagueSeg, setLeagueSeg] = useState<'week' | 'all'>('week');

  const toggleChip = (k: string) => setChips((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]));

  return (
    <Screen title={t('dev.title')}>
      <Text variant="body" color="inkMuted">
        {t('dev.subtitle')}
      </Text>

      <Section title={t('theme.title')}>
        <SegmentedTabs<ThemeMode>
          testID="theme-tabs"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'light', label: t('theme.light') },
            { value: 'dark', label: t('theme.dark') },
            { value: 'system', label: t('theme.system') },
          ]}
        />
        <Text variant="title2" accessibilityRole="header">
          {t('lang.title')}
        </Text>
        <SegmentedTabs<UiLocale>
          testID="lang-tabs"
          value={locale}
          onChange={setLocale}
          options={[
            { value: 'ko', label: t('lang.ko') },
            { value: 'ja', label: t('lang.ja') },
          ]}
        />
      </Section>

      <Section title={t('dev.section.type')}>
        <Text variant="display" lang="ja">
          {t('dev.sentence')}
        </Text>
        <Text variant="title1">{t('dev.type.title1')}</Text>
        <Text variant="title2">{t('dev.type.title2')}</Text>
        <Text variant="body">{t('dev.type.body')}</Text>
        <Text variant="callout">{t('dev.type.callout')}</Text>
        <Text variant="caption" color="inkMuted">
          {t('dev.type.caption')}
        </Text>
        <Text variant="micro" color="inkMuted">
          {t('dev.type.micro')}
        </Text>
        <Text variant="callout" color="successText">
          {t('lang.title')} ✓ 1,234
        </Text>
        <Text variant="callout" color="dangerText">
          {t('dev.btn.danger')} · 987
        </Text>
      </Section>

      <Section title={t('dev.section.buttons')}>
        <Button label={t('dev.btn.primary')} icon={Mic} />
        <View style={styles.row}>
          <Button variant="secondary" label={t('dev.btn.secondary')} />
          <Button variant="ghost" label={t('dev.btn.ghost')} />
          <Button variant="danger" label={t('dev.btn.danger')} />
        </View>
        <Button label={t('dev.btn.loading')} loading />
        <Button label={t('dev.btn.primary')} disabled />
        <Button variant="secondary" label={t('dev.btn.secondary')} disabled />
        <View style={styles.row}>
          <IconButton icon={Bell} label={t('dev.btn.icon')} />
          <IconButton icon={Bell} label={t('dev.btn.icon')} dot />
        </View>
      </Section>

      <Section title={t('dev.section.inputs')}>
        <View style={styles.wrap}>
          {(['a', 'b', 'c', 'd'] as const).map((k) => (
            <Chip key={k} label={t(`dev.chip.${k}`)} selected={chips.includes(k)} onPress={() => toggleChip(k)} />
          ))}
        </View>
        <SegmentedTabs value={seg} onChange={setSeg} options={[{ value: 'week', label: t('dev.seg.week') }, { value: 'all', label: t('dev.seg.all') }]} />
        <ConsentRow
          large
          label={t('consent.required')}
          checked={consent.all}
          onToggle={() => setConsent((s) => ({ all: !s.all, terms: !s.all, marketing: !s.all }))}
        />
        <ConsentRow label={t('dev.consent.terms')} required checked={consent.terms} onToggle={() => setConsent((s) => ({ ...s, terms: !s.terms }))} onView={() => setSheet(true)} />
        <ConsentRow label={t('dev.consent.marketing')} checked={consent.marketing} onToggle={() => setConsent((s) => ({ ...s, marketing: !s.marketing }))} />
      </Section>

      <Section title={t('dev.section.lists')}>
        <Card>
          <ListRow icon={Mic} title={t('dev.card.title')} subtitle={t('dev.card.sub')} chevron onPress={() => {}} />
          <ListRow icon={BookOpen} title={t('dev.card.title')} done last />
        </Card>
        <Card onPress={() => toast.show(t('toast.saved'), 'success')} accessibilityLabel={t('dev.card.title')}>
          <Text variant="callout">{t('dev.card.title')}</Text>
          <Text variant="caption" color="inkMuted">
            {t('dev.card.sub')} · {t('dev.card.value')}
          </Text>
        </Card>
        <Card inverted large>
          <Text variant="title2" color="primaryFg">
            {t('dev.card.title')}
          </Text>
        </Card>
        <View>
          <Accordion title={t('dev.acc.title')} defaultOpen>
            <Text variant="body" color="inkMuted">
              {t('dev.acc.body')}
            </Text>
          </Accordion>
          <Accordion title={t('dev.row.settings')}>
            <ListRow icon={Settings} title={t('dev.row.settings')} chevron />
            <ListRow icon={ShieldOff} title={t('dev.row.blocked')} value="1" chevron />
            <ListRow icon={FileCheck} title={t('dev.row.consent')} chevron last />
          </Accordion>
        </View>
      </Section>

      <Section title={t('dev.section.badges')}>
        <View style={styles.wrap}>
          <Badge kind="level" label={t('badge.level', { n: 3 })} />
          <Badge kind="flag" prefix="🇯🇵" label={t('lang.ja')} />
          <Badge kind="demo" label={t('badge.demo')} />
          <Badge kind="count" label="3" />
        </View>
        <AiContent value={asAi(t('dev.ai.character'), 'character')} />
        <AiContent value={asAi(t('dev.ai.correction'), 'correction')} />
        <View style={styles.cardGap}>
          <AiContent value={asAi(t('dev.sentence'), 'example')} variant="callout" />
          <AiContent value={asAi(t('dev.sentenceMeaning'), 'translation')} variant="callout" />
          <AiContent value={asAi(t('dev.type.body'), 'draft')} variant="callout" />
        </View>
      </Section>

      <Section title={t('dev.section.learning')}>
        <Card>
          <WeekStrip days={WEEK} todayIndex={2} />
        </Card>
        <Text variant="callout">{t('dev.score.rate')}</Text>
        <ScoreSelector value={score} onChange={setScore} label={t('dev.score.rate')} />
        <ScoreBars
          items={[
            { label: t('dev.bar.pronunciation'), score: 4.2 },
            { label: t('dev.bar.natural'), score: 3.6 },
            { label: t('dev.bar.clear'), score: 4.8 },
          ]}
        />
        <View style={styles.states}>
          <RecordButton recording={recording} level={0.6} remaining={0.65} remainingSeconds={13} onPress={() => setRecording((r) => !r)} testID="record" />
          <RecordButton recording level={0.8} remaining={0.4} remainingSeconds={8} />
        </View>
        <AudioPlayer playing={playing} durationSec={8} onToggle={() => setPlaying((p) => !p)} />
      </Section>

      <Section title={t('dev.section.exchange')}>
        <ProfileCard name={t('dev.profile.name')} meta={t('dev.profile.meta')} tags={[t('badge.level', { n: 2 })]} demo />
        <LockedCard title={t('locked.title')} body={t('locked.body')} ctaLabel={t('locked.cta')} onCta={() => {}} />
      </Section>

      <Section title={t('dev.section.states')}>
        <Card style={styles.cardGap}>
          <Skeleton width="60%" height={20} />
          <Skeleton height={14} />
          <Skeleton width="80%" height={14} />
          <Skeleton width={44} height={44} round />
        </Card>
        <Card>
          <EmptyState title={t('dev.state.emptyTitle')} body={t('dev.state.emptyBody')} actionLabel={t('dev.state.emptyAction')} onAction={() => {}} />
        </Card>
        <Card>
          <ErrorState onRetry={() => {}} />
        </Card>
      </Section>

      <Section title={t('dev.section.overlay')}>
        <View style={styles.row}>
          <Button variant="secondary" label={t('dev.sheet.open')} testID="sheet-btn" onPress={() => setSheet(true)} />
          <Button variant="secondary" label={t('dev.toast.show')} testID="toast-btn" onPress={() => toast.show(t('toast.saved'), 'success')} />
        </View>
      </Section>

      <Section title={t('dev.section.league')}>
        <View style={styles.leagueBox}>
          <GradientHeader title={t('dev.league.title')} trailing={t('dev.league.left')} leading={<IconButton onGradient icon={ChevronLeft} label={t('common.back')} />}>
            <SegmentedTabs onGradient value={leagueSeg} onChange={setLeagueSeg} options={[{ value: 'week', label: t('dev.seg.week') }, { value: 'all', label: t('dev.seg.all') }]} />
            <GradientScore text={t('dev.league.score')} />
            <GradientPill text={t('dev.league.pill')} />
            <View style={styles.shortcuts}>
              <GradientShortcut icon={Mic} label={t('dev.short.record')} />
              <GradientShortcut icon={BookOpen} label={t('dev.short.learn')} />
              <GradientShortcut icon={Star} label={t('dev.short.rate')} />
            </View>
          </GradientHeader>
        </View>
      </Section>

      <Sheet visible={sheet} onClose={() => setSheet(false)} title={t('dev.sheet.title')}>
        <Text variant="body" color="inkMuted">
          {t('dev.sheet.body')}
        </Text>
        <Button label={t('common.confirm')} onPress={() => setSheet(false)} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  cardGap: { gap: space[3] },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[2] },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2], alignItems: 'flex-start' },
  center: { alignItems: 'center' },
  shortcuts: { flexDirection: 'row', justifyContent: 'center', gap: space[6] },
  states: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-start' },
  leagueBox: { borderRadius: radius.card, overflow: 'hidden' },
});
