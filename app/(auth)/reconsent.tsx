import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSession } from '@/features/auth/session';
import { LegalSheet } from '@/features/consent/LegalSheet';
import type { TKey } from '@/i18n';
import { Button } from '@/ui/Button';
import { ConsentRow } from '@/ui/ConsentRow';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { useTheme } from '@/ui/theme';
import { space } from '@/ui/tokens';

const LABEL: Record<string, TKey> = {
  terms: 'consent.terms', privacy: 'consent.privacy', overseas_transfer: 'consent.overseas', age14: 'consent.age14', marketing: 'consent.marketing', voice: 'privacy.voice',
};

/** K1: 약관 버전이 바뀌면 다시 동의해야 계속 쓸 수 있다. 바뀐 종류만 보여 준다. */
export default function Reconsent() {
  const { t } = useTheme();
  const { api, reconsentNeeded, refresh, signOut } = useSession();
  const [viewing, setViewing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const agree = async () => {
    setBusy(true);
    setError(false);
    try {
      const versions = await api.currentLegalVersions();
      for (const kind of reconsentNeeded) await api.recordConsent(kind, versions[kind] ?? 1);
      await refresh();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen testID="screen-reconsent" title={t('consent.reTitle')} contentStyle={styles.body}>
      <Text variant="body" color="inkMuted">{t('consent.reBody')}</Text>
      <View>
        {reconsentNeeded.map((kind) => (
          <ConsentRow key={kind} label={t(LABEL[kind] ?? 'consent.terms')} checked required onToggle={() => setViewing(kind)} onView={() => setViewing(kind)} />
        ))}
      </View>
      {error ? <Text variant="caption" color="dangerText" accessibilityRole="alert">{t('consent.reError')}</Text> : null}
      <Button testID="reconsent-agree" label={t('consent.reAgree')} fullWidth loading={busy} onPress={() => void agree()} />
      <Button label={t('settings.logout')} variant="ghost" fullWidth onPress={() => void signOut()} />
      <LegalSheet kind={viewing} title={t(LABEL[viewing ?? 'terms'] ?? 'consent.terms')} onClose={() => setViewing(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({ body: { gap: space[5] } });
