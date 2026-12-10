import { useState } from 'react';
import { Platform, Share, StyleSheet, Switch, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { ConsentItem } from '@/features/auth/api';
import { useSession } from '@/features/auth/session';
import type { TKey } from '@/i18n';
import { useAsync } from '@/lib/useAsync';
import { Button } from '@/ui/Button';
import { DeleteAccountSheet } from '@/features/safety/DeleteAccountSheet';
import { Sheet } from '@/ui/Sheet';
import { ErrorState } from '@/ui/ErrorState';
import { ListRow } from '@/ui/ListRow';
import { Screen, Section } from '@/ui/Screen';
import { Skeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';
import { useToast } from '@/ui/Toast';
import { TopBar } from '@/ui/TopBar';
import { useTheme } from '@/ui/theme';
import { space } from '@/ui/tokens';

const KIND_LABEL: Record<string, TKey> = {
  terms: 'consent.terms', privacy: 'consent.privacy', overseas_transfer: 'consent.overseas', age14: 'consent.age14', marketing: 'consent.marketing', voice: 'privacy.voice',
};
const dateOf = (iso: string) => iso.slice(0, 10);

/** K5 설정 > 개인정보: 동의 내역 · 마케팅/음성 동의 철회 · 내 데이터 내려받기 · 계정 삭제(자리). */
export default function Privacy() {
  const { t, c } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const { api } = useSession();
  const [askDelete, setAskDelete] = useState(false);
  const q = useAsync<ConsentItem[]>(() => api.listConsents(), []);
  const items = q.data;
  const failed = q.failed;
  const load = q.reload;
  const [busy, setBusy] = useState(false);
  const [askWithdraw, setAskWithdraw] = useState(false);

  const active = (kind: string) => items?.find((i) => i.kind === kind && i.withdrawn_at === null);

  const setMarketing = async (on: boolean) => {
    setBusy(true);
    try {
      if (on) {
        const v = await api.currentLegalVersions();
        await api.recordConsent('marketing', v.marketing ?? 1);
      } else await api.withdrawConsent('marketing');
      load();
    } catch {
      toast?.show(t('settings.saveError'), 'info');
    } finally {
      setBusy(false);
    }
  };

  const withdrawVoice = async (choice: 'delete' | 'keep_private') => {
    setBusy(true);
    setAskWithdraw(false);
    try {
      await api.withdrawConsent('voice', choice);
      load();
    } catch {
      toast?.show(t('settings.saveError'), 'info');
    } finally {
      setBusy(false);
    }
  };

  const exportData = async () => {
    setBusy(true);
    try {
      const json = JSON.stringify(await api.exportMyData(), null, 2);
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
        a.download = 'naru-my-data.json';
        a.click();
        URL.revokeObjectURL(a.href);
      } else await Share.share({ message: json });
      toast?.show(t('privacy.exportDone'));
    } catch {
      toast?.show(t('privacy.error'), 'info');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen testID="screen-privacy" title={t('privacy.title')} contentStyle={styles.body}>
      <TopBar onBack={() => router.back()} />

      {failed ? (
        <ErrorState onRetry={load} />
      ) : items === null ? (
        <View style={styles.skeleton}>
          <Skeleton height={56} />
          <Skeleton height={56} />
          <Skeleton height={56} />
        </View>
      ) : (
        <>
          <Section title={t('privacy.history')}>
            {items.length === 0 ? (
              <Text variant="body" color="inkMuted">{t('privacy.historyEmpty')}</Text>
            ) : (
              items.map((i, idx) => (
                <ListRow
                  key={`${i.kind}-${i.version}-${i.granted_at}`}
                  title={t(KIND_LABEL[i.kind] ?? 'consent.terms')}
                  subtitle={i.withdrawn_at ? t('privacy.withdrawnOn', { date: dateOf(i.withdrawn_at) }) : t('privacy.agreedOn', { date: dateOf(i.granted_at) })}
                  value={`v${i.version}`}
                  last={idx === items.length - 1}
                />
              ))
            )}
          </Section>

          <Section>
            <View style={[styles.switchRow, { borderBottomColor: c.line }]}>
              <Text variant="callout" style={styles.flex}>{t('privacy.marketingOn')}</Text>
              <Switch
                testID="marketing-switch"
                accessibilityLabel={t('privacy.marketingOn')}
                disabled={busy}
                value={!!active('marketing')}
                onValueChange={(v) => void setMarketing(v)}
                trackColor={{ false: c.inkMuted, true: c.success }}
                thumbColor={c.paper}
              />
            </View>
            <View style={styles.voice}>
              <View style={styles.flex}>
                <Text variant="callout">{t('privacy.voice')}</Text>
                {active('voice') ? (
                  <Text variant="caption" color="inkMuted">{t('privacy.agreedOn', { date: dateOf(active('voice')!.granted_at) })}</Text>
                ) : (
                  <Text variant="caption" color="inkMuted">{t('privacy.voiceNone')}</Text>
                )}
              </View>
              {active('voice') ? <Button testID="voice-withdraw" label={t('privacy.withdraw')} variant="secondary" disabled={busy} onPress={() => setAskWithdraw(true)} /> : null}
            </View>
          </Section>

          <Section>
            <Button testID="export-data" label={t('privacy.export')} variant="secondary" fullWidth loading={busy} onPress={() => void exportData()} />
            <Button testID="delete-account" label={t('privacy.delete')} variant="danger" fullWidth onPress={() => setAskDelete(true)} />
          </Section>
        </>
      )}
      <DeleteAccountSheet visible={askDelete} onClose={() => setAskDelete(false)} />
      <Sheet visible={askWithdraw} onClose={() => setAskWithdraw(false)} title={t('privacy.withdrawTitle')} testID="withdraw-sheet">
        <Text variant="body" color="inkMuted">{t('privacy.withdrawBody')}</Text>
        <Button testID="withdraw-delete" variant="danger" fullWidth label={t('privacy.withdrawDelete')} onPress={() => void withdrawVoice('delete')} />
        <Button testID="withdraw-keep" variant="secondary" fullWidth label={t('privacy.withdrawKeep')} onPress={() => void withdrawVoice('keep_private')} />
        <Text variant="caption" color="inkMuted">{t('privacy.withdrawKeepNote')}</Text>
        <Button variant="ghost" fullWidth label={t('common.cancel')} onPress={() => setAskWithdraw(false)} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { gap: space[8] },
  skeleton: { gap: space[3] },
  flex: { flex: 1 },
  switchRow: { flexDirection: 'row', alignItems: 'center', minHeight: 56, borderBottomWidth: 1 },
  voice: { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 64 },
});
