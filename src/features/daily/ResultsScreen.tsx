import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronDown, ChevronUp, Flag, Heart, Play, Trash2 } from 'lucide-react-native';
import { EVAL_CRITERIA } from '@/core/constants';
import { playUri, stopPlayback } from '@/lib/audio';
import { deleteRecording, getAudio, markHelpful, markThanked, myRecordings, recordingAverage, type Recording } from '@/features/world/recordings';
import { relativeTime } from '@/features/world/format';
import { useMe } from '@/features/world/useMe';
import type { TKey } from '@/i18n';
import { Badge } from '@/ui/Badge';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { EmptyState } from '@/ui/EmptyState';
import { PressableScale } from '@/ui/motion';
import { Screen } from '@/ui/Screen';
import { ScoreBars } from '@/ui/ScoreBars';
import { Sheet } from '@/ui/Sheet';
import { Skeleton } from '@/ui/Skeleton';
import { ReportSheet, type ReportTargetInput } from '@/features/safety/ReportSheet';
import { isHiddenFor } from '@/features/world/safety';
import { Text } from '@/ui/Text';
import { useToast } from '@/ui/Toast';
import { useTheme } from '@/ui/theme';
import { radius, space } from '@/ui/tokens';

/** D-05 내 녹음 결과: 문장 · 평균 · 상태 → 펼치면 듣기 · 공개 범위 · 항목별 막대 · 코멘트 · 도움이 됐어요 · 감사해요 · 삭제. */
export function ResultsScreen() {
  const { t, c } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const me = useMe();
  const [openId, setOpenId] = useState<string | null>(null);
  const [del, setDel] = useState<Recording | null>(null);
  const [report, setReport] = useState<ReportTargetInput | null>(null);

  const list = me.ready ? myRecordings(me.uid, me.rev) : null;

  const body = (() => {
    if (!list) return <View style={styles.stack}><Skeleton height={88} /><Skeleton height={88} /></View>;
    if (list.length === 0) {
      return <EmptyState testID="results-empty" title={t('results.empty')} body={t('results.emptyBody')} actionLabel={t('results.emptyCta')} onAction={() => router.replace('/daily')} />;
    }
    return (
      <View style={styles.stack}>
        {list.map((r) => {
          const avg = recordingAverage(r);
          const open = openId === r.id;
          const status = r.evaluations.length === 0 ? t('results.waiting') : t('results.evaluated', { n: r.evaluations.length });
          return (
            <Card key={r.id} testID={`rec-${r.id}`}>
              <PressableScale testID="rec-toggle" accessibilityRole="button" accessibilityLabel={`${r.sentence}, ${status}`} onPress={() => setOpenId(open ? null : r.id)} style={styles.head}>
                <View style={styles.flex}>
                  <Text variant="title2" lang={r.language} numberOfLines={1}>{r.sentence}</Text>
                  <Text variant="caption" color="inkMuted" testID="rec-status">{status}</Text>
                </View>
                {avg ? (
                  <View testID="rec-score" accessible accessibilityLabel={t('results.average', { n: avg.overall.toFixed(1) })} style={styles.score}>
                    <Text variant="display">{avg.overall.toFixed(1)}</Text>
                    <Text variant="caption" color="inkMuted">/5</Text>
                  </View>
                ) : null}
                {open ? <ChevronUp size={18} color={c.inkMuted} /> : <ChevronDown size={18} color={c.inkMuted} />}
              </PressableScale>
              {open ? (
                <View style={styles.stack}>
                  <View style={styles.row}>
                    <PressableScale
                      testID="rec-play"
                      accessibilityRole="button"
                      accessibilityLabel={t('daily.playMine')}
                      onPress={async () => {
                        const uri = await getAudio(r.id);
                        if (!uri) return toast.show(t('results.noAudio'));
                        stopPlayback();
                        playUri(uri);
                      }}
                      style={[styles.play, { backgroundColor: c.surfaceSunken, borderColor: c.lineStrong }]}
                    >
                      <Play size={16} color={c.ink} fill={c.ink} />
                      <Text variant="callout">{t('audio.play')}</Text>
                      <Text variant="caption" color="inkMuted">{`${r.seconds.toFixed(1)}s`}</Text>
                    </PressableScale>
                    <Text variant="caption" color="inkMuted" testID="rec-visibility">{r.ownerOnly ? t('results.ownerOnly') : t('results.vis', { v: t(`daily.vis.${r.visibility}` as TKey) })}</Text>
                  </View>
                  {avg ? <ScoreBars items={EVAL_CRITERIA.map((k) => ({ label: t(`crit.${k}` as TKey), score: avg.byCriterion[k] }))} /> : null}
                  {r.evaluations.filter((e) => !isHiddenFor(me.uid, 'evaluation', e.id)).map((e) => (
                    <View key={e.id} testID="eval-item" style={[styles.comment, { borderColor: c.line }]}>
                      <View style={styles.row}>
                        <Badge kind="flag" label={e.country === 'kr' ? 'KR' : 'JP'} />
                        <Text variant="callout" weight={700}>{e.name}</Text>
                        {e.demo ? <Badge kind="demo" label={t('badge.demo')} /> : null}
                        <Text variant="caption" color="inkMuted">{relativeTime(e.createdAt, t)}</Text>
                      </View>
                      <Text variant="caption" color="inkMuted">{t('results.good')}</Text>
                      <Text variant="body" lang={r.language}>{e.good}</Text>
                      <Text variant="caption" color="inkMuted">{t('results.improve')}</Text>
                      <Text variant="body" lang={r.language}>{e.improve}</Text>
                      <View style={styles.row}>
                        <Button testID="eval-helpful" variant="secondary" style={styles.half} label={t('results.helpful')} icon={Heart} disabled={e.helpful} onPress={() => markHelpful(me.uid, r.id, e.id)} />
                        <Button testID="eval-thanks" variant="secondary" style={styles.half} label={t('results.thanks')} disabled={e.thanked} onPress={() => markThanked(me.uid, r.id, e.id)} />
                      </View>
                      <Button testID="eval-report-item" variant="ghost" style={styles.flush} icon={Flag} label={t('report.button')} onPress={() => setReport({ targetType: 'evaluation', targetId: e.id, targetUserId: e.evaluatorId, targetName: e.name, snapshot: `${e.good} / ${e.improve}` })} />
                    </View>
                  ))}
                  <Button testID="rec-delete" variant="danger" style={styles.flush} label={t('results.delete')} icon={Trash2} onPress={() => setDel(r)} />
                </View>
              ) : null}
            </Card>
          );
        })}
      </View>
    );
  })();

  return (
    <Screen testID="screen-results" footer={list && list.length > 0 ? <Button fullWidth testID="results-to-eval" label={t('results.toEvaluate')} onPress={() => router.push('/evaluate')} /> : undefined} onBack={() => router.back()} title={t('results.title')}>
      {body}
      <ReportSheet target={report} onClose={() => setReport(null)} />
      <Sheet visible={!!del} onClose={() => setDel(null)} title={t('results.deleteTitle')} testID="delete-sheet">
        <Text variant="body" color="inkMuted">{t('results.deleteBody')}</Text>
        <Button
          testID="delete-confirm"
          variant="danger"
          label={t('results.deleteConfirm')}
          fullWidth
          onPress={() => {
            if (del) deleteRecording(me.uid, del.id);
            setDel(null);
            toast.show(t('results.deleted'));
          }}
        />
        <Button variant="ghost" label={t('common.cancel')} fullWidth onPress={() => setDel(null)} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  score: { flexDirection: 'row', alignItems: 'baseline', gap: 2 },
  flush: { paddingHorizontal: space[2], marginLeft: -space[2], minHeight: 44 },
  stack: { gap: space[4] },
  flex: { flex: 1 },
  half: { flex: 1, minHeight: 44, paddingHorizontal: space[3] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[2], flexWrap: 'wrap' },
  head: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  play: { flexDirection: 'row', alignItems: 'center', gap: space[2], minHeight: 44, paddingHorizontal: space[4], borderRadius: radius.pill, borderWidth: 1 },
  comment: { gap: space[1], borderTopWidth: 1, paddingTop: space[3] },
});
