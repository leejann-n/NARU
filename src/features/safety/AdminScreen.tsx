import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ADMIN_DECISIONS } from '@/core/constants';
import type { AdminDecision } from '@/core/moderation';
import type { TKey } from '@/i18n';
import { useSession } from '@/features/auth/session';
import { decideAppeal, decideReport, historyOf, isAdminUid, markOf, safety, type ReportRecord } from '@/features/world/safety';
import { useMe } from '@/features/world/useMe';
import { Badge } from '@/ui/Badge';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { EmptyState } from '@/ui/EmptyState';
import { PressableScale } from '@/ui/motion';
import { Screen } from '@/ui/Screen';
import { SegmentedTabs } from '@/ui/SegmentedTabs';
import { Skeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';
import { TextField } from '@/ui/TextField';
import { useToast } from '@/ui/Toast';
import { useTheme } from '@/ui/theme';
import { space } from '@/ui/tokens';

const age = (iso: string, t: (k: TKey, p?: Record<string, string | number>) => string) => {
  const m = Math.max(1, Math.round((Date.now() - Date.parse(iso)) / 60000));
  return m < 60 ? t('time.minutesAgo', { n: m }) : m < 1440 ? t('time.hoursAgo', { n: Math.round(m / 60) }) : t('time.daysAgo', { n: Math.round(m / 1440) });
};

/** S-08 관리자(웹): 신고 대기열(중대 먼저 · 오래된 순) → 상세(내용 · 증거 · 이력) → 결정 + 메모. 이의 제기 처리. 모든 결정은 moderation_actions에 남는다. */
export function AdminScreen() {
  const { t, c } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const { profile } = useSession();
  const me = useMe();
  const [tab, setTab] = useState<'queue' | 'appeals'>('queue');
  const [openId, setOpenId] = useState<string | null>(null);
  const [memo, setMemo] = useState('');

  if (!me.ready) return <Screen testID="screen-admin" title={t('screen.admin.title')}><Skeleton height={72} /><Skeleton height={72} /></Screen>;
  if (!profile || !isAdminUid(profile.id)) return <Screen testID="screen-admin" onBack={() => router.back()} title={t('screen.admin.title')}><EmptyState testID="admin-noaccess" title={t('admin.noAccess')} /></Screen>;

  const s = safety();
  const queue = s.reports.filter((r) => r.status === 'open').sort((a, b) => Number(b.severity === 'critical') - Number(a.severity === 'critical') || a.createdAt.localeCompare(b.createdAt));
  const appeals = s.appeals.filter((a) => a.status === 'open');
  const open: ReportRecord | undefined = openId ? s.reports.find((r) => r.id === openId) : undefined;
  const label = (r: ReportRecord) => t(`reason.${r.reason}` as TKey);

  if (open) {
    const hist = historyOf(open.targetUserId, me.rev);
    const same = s.reports.filter((r) => r.targetUserId === open.targetUserId && r.status === 'open').length;
    return (
      <Screen testID="screen-admin-detail" onBack={() => { setOpenId(null); setMemo(''); }} title={t('admin.detail')}>
        <Card large style={styles.stack}>
          <View style={styles.line}>
            {open.severity === 'critical' ? <Badge kind="count" label={t('admin.critical')} /> : null}
            <Text variant="title2" style={styles.flex}>{label(open)}</Text>
          </View>
          <Text variant="caption" color="inkMuted">{t('admin.target')}: {open.targetName} · {t(`admin.targetType.${open.targetType}` as TKey)} · {t('admin.status', { s: t(`status.${markOf(open.targetUserId, me.rev).status}` as TKey) })}</Text>
          <Text variant="caption" color="inkMuted">{t('admin.reporter')}: {open.reporterName || '-'} · {same}</Text>
          {open.hidden ? <Text variant="caption" weight={700}>{t('admin.hiddenNow')}</Text> : null}
        </Card>
        <Card style={styles.stack}>
          <Text variant="callout" weight={700}>{t('admin.snapshot')}</Text>
          <Text testID="admin-snapshot" variant="body">{open.snapshot}</Text>
          {open.detail ? <Text variant="caption" color="inkMuted">{open.detail}</Text> : null}
        </Card>
        <Card style={styles.stack}>
          <Text variant="callout" weight={700}>{t('admin.history')}</Text>
          {hist.length === 0 ? <Text variant="caption" color="inkMuted">{t('admin.history.none')}</Text> : hist.map((h) => (
            <Text key={h.id} variant="caption" color="inkMuted">{t(`admin.decision.${h.decision}` as TKey)} · {age(h.at, t)} · {h.memo}</Text>
          ))}
        </Card>
        <TextField testID="admin-memo" label={t('admin.memo')} placeholder={t('admin.memoPh')} value={memo} onChangeText={setMemo} multiline />
        <View style={styles.decisions}>
          {ADMIN_DECISIONS.map((d: AdminDecision) => (
            <Button
              key={d}
              testID={`decide-${d}`}
              variant={d === 'ban' ? 'danger' : d === ADMIN_DECISIONS[0] ? 'primary' : 'secondary'}
              fullWidth
              label={t(`admin.decision.${d}` as TKey)}
              onPress={() => {
                const r = decideReport(profile.id, open.id, d, memo);
                if (r.ok) {
                  toast.show(t('admin.decided'), 'success');
                  setOpenId(null);
                  setMemo('');
                }
              }}
            />
          ))}
        </View>
      </Screen>
    );
  }

  return (
    <Screen testID="screen-admin" onBack={() => router.back()} title={t('screen.admin.title')}>
      <SegmentedTabs
        testID="admin-tabs"
        value={tab}
        onChange={setTab}
        options={[{ value: 'queue', label: `${t('admin.queue')} ${queue.length}` }, { value: 'appeals', label: `${t('admin.appeals')} ${appeals.length}` }]}
      />
      {tab === 'queue' ? (
        queue.length === 0 ? <EmptyState testID="admin-empty" title={t('admin.queue.empty')} /> : (
          <View testID="admin-queue" style={styles.stack}>
            {queue.map((r) => (
              <PressableScale key={r.id} testID="admin-item" accessibilityRole="button" accessibilityLabel={`${label(r)} ${r.targetName}`} onPress={() => setOpenId(r.id)} style={[styles.item, { backgroundColor: c.surface, borderColor: c.line }]}>
                <View style={[styles.dot, { backgroundColor: r.severity === 'critical' ? c.danger : c.inkMuted }]} />
                <View style={styles.flex}>
                  <Text variant="callout" weight={r.severity === 'critical' ? 700 : 500}>{label(r)}</Text>
                  <Text variant="caption" color="inkMuted">{r.targetName} · {t(`admin.targetType.${r.targetType}` as TKey)} · {age(r.createdAt, t)}</Text>
                </View>
                {r.severity === 'critical' ? <Badge kind="count" label={t('admin.critical')} /> : null}
              </PressableScale>
            ))}
          </View>
        )
      ) : appeals.length === 0 ? (
        <EmptyState testID="appeals-empty" title={t('admin.appeals.empty')} />
      ) : (
        <View testID="admin-appeals" style={styles.stack}>
          {appeals.map((a) => (
            <Card key={a.id} testID="appeal-item" style={styles.stack}>
              <Text variant="callout" weight={700}>{a.userId}</Text>
              <Text variant="body">{a.text}</Text>
              <View style={styles.line}>
                <Button testID="appeal-accept" label={t('admin.accept')} onPress={() => { decideAppeal(profile.id, a.id, true); toast.show(t('admin.decided'), 'success'); }} />
                <Button testID="appeal-reject" variant="secondary" label={t('admin.reject')} onPress={() => { decideAppeal(profile.id, a.id, false); toast.show(t('admin.decided'), 'success'); }} />
              </View>
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space[3] },
  line: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  flex: { flex: 1 },
  item: { flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[4], borderRadius: 20, borderWidth: 1 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  decisions: { gap: space[2] },
});
