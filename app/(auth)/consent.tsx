import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { REQUIRED_SIGNUP_CONSENTS } from '@/core/constants';
import { LangToggle } from '@/features/auth/LangToggle';
import { useSession } from '@/features/auth/session';
import { LegalSheet } from '@/features/consent/LegalSheet';
import type { TKey } from '@/i18n';
import { useAsync } from '@/lib/useAsync';
import { Button } from '@/ui/Button';
import { ConsentRow } from '@/ui/ConsentRow';
import { ErrorState } from '@/ui/ErrorState';
import { Screen } from '@/ui/Screen';
import { Skeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';
import { TopBar } from '@/ui/TopBar';
import { useTheme } from '@/ui/theme';
import { space } from '@/ui/tokens';

const ITEMS: { kind: string; key: TKey; required: boolean }[] = [
  { kind: 'terms', key: 'consent.terms', required: true },
  { kind: 'privacy', key: 'consent.privacy', required: true },
  { kind: 'overseas_transfer', key: 'consent.overseas', required: true },
  { kind: 'age14', key: 'consent.age14', required: true },
  { kind: 'marketing', key: 'consent.marketing', required: false },
];

/** A-07 동의: "전체 동의" 큰 행 + 개별 행(필수 4 · 선택 1) + 전문 시트. 필수가 다 체크돼야 다음. 기록은 프로필 완료 때 서버가 함께 남긴다. */
export default function Consent() {
  const { t } = useTheme();
  const { api, signOut, setDraft, draft } = useSession();
  const q = useAsync(() => api.currentLegalVersions(), []);
  const versions = q.data;
  const failed = q.failed;
  const [checked, setChecked] = useState<Record<string, boolean>>(() => Object.fromEntries(draft.consents.map((c) => [c.kind, true])));
  const [viewing, setViewing] = useState<string | null>(null);

  const all = ITEMS.every((i) => checked[i.kind]);
  const requiredOk = REQUIRED_SIGNUP_CONSENTS.every((k) => checked[k]);
  const toggleAll = () => setChecked(Object.fromEntries(ITEMS.map((i) => [i.kind, !all])));

  const next = () => {
    if (!versions || !requiredOk) return;
    setDraft({ consents: ITEMS.filter((i) => checked[i.kind]).map((i) => ({ kind: i.kind, version: versions[i.kind] ?? 1 })) });
  };

  return (
    <Screen testID="screen-consent" title={t('consent.title')} contentStyle={styles.body} footer={<Button testID="consent-next" label={t('consent.next')} fullWidth disabled={!requiredOk || versions === null} onPress={next} />}>
      <TopBar onBack={() => void signOut()} right={<LangToggle />} />
      <Text variant="body" color="inkMuted">{t('consent.subtitle')}</Text>
      {failed ? (
        <ErrorState onRetry={q.reload} />
      ) : versions === null ? (
        <View style={styles.list}>
          {ITEMS.map((i) => <Skeleton key={i.kind} height={52} />)}
        </View>
      ) : (
        <View>
          <ConsentRow testID="consent-all" large label={t('consent.all')} checked={all} onToggle={toggleAll} />
          <View style={styles.rows}>
            {ITEMS.map((i) => (
              <ConsentRow
                key={i.kind}
                testID={`consent-${i.kind}`}
                label={t(i.key)}
                required={i.required}
                checked={!!checked[i.kind]}
                onToggle={() => setChecked((c) => ({ ...c, [i.kind]: !c[i.kind] }))}
                onView={() => setViewing(i.kind)}
              />
            ))}
          </View>
        </View>
      )}
      <Text variant="caption" color="inkMuted">{t('consent.draftNotice')}</Text>
      <LegalSheet kind={viewing} title={t((ITEMS.find((i) => i.kind === viewing)?.key ?? 'consent.terms') as TKey)} onClose={() => setViewing(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { gap: space[5] },
  list: { gap: space[2] },
  rows: { marginTop: space[3] },
});
