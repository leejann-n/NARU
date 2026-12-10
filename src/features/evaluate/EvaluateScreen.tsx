import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check, Flag, Volume2 } from 'lucide-react-native';
import type { Evaluator } from '@/core/evaluation';
import { EVAL_CRITERIA, EVAL_COMMENT_MAX } from '@/core/constants';
import { speak, stopSpeaking } from '@/lib/audio';
import { haptics } from '@/lib/haptics';
import { evaluationPool, submitEvaluation } from '@/features/world/recordings';
import { todaySentence, useMe } from '@/features/world/useMe';
import { useDemoGuard } from '@/features/demo/DemoGate';
import type { TKey } from '@/i18n';
import { Badge } from '@/ui/Badge';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { EmptyState } from '@/ui/EmptyState';
import { Screen } from '@/ui/Screen';
import { ScoreSelector } from '@/ui/ScoreSelector';
import { Skeleton } from '@/ui/Skeleton';
import { ReportSheet, type ReportTargetInput } from '@/features/safety/ReportSheet';
import { Text } from '@/ui/Text';
import { TextField } from '@/ui/TextField';
import { useToast } from '@/ui/Toast';
import { useTheme } from '@/ui/theme';
import { space } from '@/ui/tokens';

type Crit = (typeof EVAL_CRITERIA)[number];

/** D-04 평가하기: 들어 보고 4항목 점수 + 코멘트 → 보내면 다음 녹음. 같은 그룹 · 같은 언어 · 중복 불가는 core canEvaluate가 판정한다. */
export function EvaluateScreen() {
  const { t, c } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const guard = useDemoGuard();
  const me = useMe();
  const [scores, setScores] = useState<Partial<Record<Crit, number>>>({});
  const [good, setGood] = useState('');
  const [improve, setImprove] = useState('');
  const [sent, setSent] = useState(false);
  const [report, setReport] = useState<ReportTargetInput | null>(null);
  const [showNeed, setShowNeed] = useState(false);

  if (!me.ready || !me.profile) {
    return <Screen testID="screen-evaluate"><View style={styles.stack}><Skeleton height={160} /><Skeleton height={200} /></View></Screen>;
  }
  const profile = me.profile;
  const ev: Evaluator = { id: me.uid, nativeLanguage: profile.native_language, cohort: profile.cohort ?? 'minor', status: profile.status };
  const pool = evaluationPool(me.uid, ev, (lang) => todaySentence(lang).text, me.rev);
  const item = pool[0];

  const next = () => {
    stopSpeaking();
    setScores({});
    setGood('');
    setImprove('');
    setSent(false);
    setShowNeed(false);
  };

  if (sent) {
    return (
      <Screen testID="screen-evaluate">
        <View testID="eval-sent" style={styles.sent}>
          <Check size={40} color={c.success} strokeWidth={3} />
          <Text variant="title1" align="center">{t('eval.done')}</Text>
          <Button testID="eval-next" label={pool.length > 0 ? t('common.next') : t('common.back')} fullWidth onPress={pool.length > 0 ? next : () => router.back()} />
        </View>
      </Screen>
    );
  }
  if (!item) {
    return (
      <Screen testID="screen-evaluate" title={t('eval.title')} onBack={() => router.back()}>
        <EmptyState testID="eval-empty" title={t('eval.empty')} body={t('eval.emptyBody')} />
      </Screen>
    );
  }
  const complete = EVAL_CRITERIA.every((k) => scores[k] !== undefined);

  return (
    <Screen testID="screen-evaluate" title={t('eval.title')} onBack={() => router.back()} footer={
      <>
      <Button
          testID="eval-submit"
          dimmed={!complete}
          label={t('eval.submit')}
          fullWidth
          onPress={() => {
            if (!complete) return setShowNeed(true);
            guard('evaluate', () => {
              try {
                submitEvaluation(me.uid, ev, item, { scores, good, improve });
                haptics.success();
                setSent(true);
              } catch {
                toast.show(t('daily.error'));
              }
            });
          }}
        />
      </>
    }>
      <Card large testID="eval-card" style={styles.cardGap}>
        <View style={styles.row}>
          <Badge kind="flag" label={item.person.country === 'kr' ? 'KR' : 'JP'} />
          <Text variant="callout" weight={700}>{item.person.nickname}</Text>
          <Badge kind="demo" label={t('badge.demo')} />
        </View>
        <Text variant="title1" lang={item.language} testID="eval-sentence">{item.sentence}</Text>
        <Button testID="eval-listen" variant="secondary" icon={Volume2} label={t('eval.listen')} onPress={() => speak(item.sentence, item.language)} />
        <Text variant="caption" color="inkMuted">{t('eval.demoNote')}</Text>
      </Card>

      <Text variant="caption" color="inkMuted">{t('eval.scaleHint')}</Text>
      {EVAL_CRITERIA.map((k) => (
        <View key={k} style={styles.scoreRow}>
          <Text variant="callout" weight={700} numberOfLines={1} style={styles.critLabel}>{t(`crit.${k}` as TKey)}</Text>
          <ScoreSelector label={t(`crit.${k}` as TKey)} value={scores[k] ?? null} onChange={(n) => setScores((s) => ({ ...s, [k]: n }))} />
        </View>
      ))}
      <TextField testID="eval-good" label={t('eval.good')} placeholder={t('eval.goodPh')} value={good} onChangeText={(v) => setGood(Array.from(v).slice(0, EVAL_COMMENT_MAX).join(''))} multiline />
      <TextField testID="eval-improve" label={t('eval.improve')} placeholder={t('eval.improvePh')} value={improve} onChangeText={(v) => setImprove(Array.from(v).slice(0, EVAL_COMMENT_MAX).join(''))} multiline />
      {showNeed && !complete ? <Text testID="eval-need" variant="callout" color="dangerText">{t('eval.need')}</Text> : null}
      <Text variant="caption" color="inkMuted" align="center">{t('eval.rewardNote')}</Text>
      <Button testID="eval-report" variant="ghost" icon={Flag} label={t('eval.report')} onPress={() => guard('report', () => setReport({ targetType: 'recording', targetId: item.id, targetUserId: item.person.id, targetName: item.person.nickname, snapshot: `${item.sentence} (${item.seconds}s)` }))} />
      <ReportSheet target={report} onClose={() => setReport(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space[3] },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: space[2], minHeight: 48 },
  critLabel: { width: 72 },
  cardGap: { gap: space[3] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  sent: { alignItems: 'center', gap: space[4], paddingTop: space[8] },
});
