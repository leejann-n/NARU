import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { SEVERITIES } from '@/core/constants';
import type { ReportReason } from '@/core/moderation';
import type { TKey } from '@/i18n';
import { useSession } from '@/features/auth/session';
import { reasonsOf, submitReport, type ReportInput } from '@/features/world/safety';
import { Button } from '@/ui/Button';
import { PressableScale } from '@/ui/motion';
import { Sheet } from '@/ui/Sheet';
import { Text } from '@/ui/Text';
import { TextField } from '@/ui/TextField';
import { useTheme } from '@/ui/theme';
import { radius, space } from '@/ui/tokens';

export type ReportTargetInput = Omit<ReportInput, 'reason' | 'detail'>;

/** S-01 신고 시트(사용자 · 메시지 · 녹음 · 평가 · 답변 · 질문 · 신조어 공통): 사유 → 상세(선택) → 보내기 → 접수 안내(자동 차단). */
export function ReportSheet({ target, onClose }: { target: ReportTargetInput | null; onClose: () => void }) {
  const { t, c } = useTheme();
  const { profile } = useSession();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [detail, setDetail] = useState('');
  const [step, setStep] = useState<'form' | 'done'>('form');
  const [error, setError] = useState('');

  const close = () => {
    setReason(null);
    setDetail('');
    setStep('form');
    setError('');
    onClose();
  };

  const critical = reasonsOf('critical');
  const others = SEVERITIES.filter((s) => s !== 'critical').flatMap((s) => reasonsOf(s));
  const isCritical = reason !== null && critical.includes(reason);
  const isUser = target?.targetType === 'user';

  const send = () => {
    if (!target || !reason || !profile) return;
    const r = submitReport({ id: profile.id, nickname: profile.nickname }, { ...target, reason, detail });
    if (r.ok) setStep('done');
    else setError(r.reason === 'reporter_restricted' ? t('report.err.restricted') : t('report.err.generic'));
  };

  const row = (r: ReportReason, bold: boolean) => (
    <PressableScale
      key={r}
      testID={`reason-${r}`}
      accessibilityRole="radio"
      accessibilityState={{ checked: reason === r }}
      accessibilityLabel={t(`reason.${r}` as TKey)}
      haptic={false}
      onPress={() => setReason(r)}
      style={[styles.row, { borderColor: reason === r ? c.ink : c.line, backgroundColor: reason === r ? c.surfaceSunken : c.surface }]}
    >
      <Text variant="callout" weight={bold ? 700 : 400} style={styles.flex}>{t(`reason.${r}` as TKey)}</Text>
      {reason === r ? <Check size={18} strokeWidth={2.5} color={c.ink} /> : null}
    </PressableScale>
  );

  return (
    <Sheet visible={!!target} onClose={close} title={step === 'done' ? t('report.done.title') : t('report.title')} testID="report-sheet">
      {step === 'done' ? (
        <>
          <Text testID="report-done" variant="body" color="inkMuted">{isUser ? t('report.done.user') : t('report.done.content')}</Text>
          <Button testID="report-close" label={t('common.close')} fullWidth onPress={close} />
        </>
      ) : (
        <>
          <ScrollView style={styles.scroll} contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
            <Text variant="caption" color="inkMuted">{isUser ? t('report.sub', { name: target?.targetName ?? '' }) : t('report.sub.content')}</Text>
            <Text variant="caption" weight={700} color="dangerText">{t('report.critical.head')}</Text>
            {critical.map((r) => row(r, true))}
            <Text variant="caption" weight={700} color="inkMuted" style={styles.head}>{t('report.other.head')}</Text>
            {others.map((r) => row(r, false))}
            {isCritical ? (
              <View testID="report-official" style={[styles.official, { backgroundColor: c.surfaceSunken }]}>
                <Text variant="caption" weight={700}>{t('report.official.title')}</Text>
                {/* TODO(EXT-07): 국가별 공적 신고 창구 링크 확정 후 연결 */}
                <Text variant="caption" color="inkMuted">{t('report.official.kr')}</Text>
                <Text variant="caption" color="inkMuted">{t('report.official.jp')}</Text>
              </View>
            ) : null}
            <TextField testID="report-detail" label={t('report.detail')} placeholder={t('report.detailPh')} value={detail} onChangeText={setDetail} maxLength={500} multiline />
          </ScrollView>
          {error ? <Text testID="report-error" variant="caption" color="dangerText" accessibilityLiveRegion="polite">{error}</Text> : null}
          <Button testID="report-submit" label={t('report.submit')} fullWidth disabled={!reason} onPress={send} />
        </>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  scroll: { maxHeight: 440 },
  list: { gap: space[2], paddingBottom: space[2] },
  head: { marginTop: space[3] },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[2], minHeight: 48, paddingHorizontal: space[4], borderRadius: radius.input, borderWidth: 1 },
  official: { gap: space[1], padding: space[3], borderRadius: radius.input, marginTop: space[2] },
});
