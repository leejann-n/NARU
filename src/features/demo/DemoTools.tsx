import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { DemoTools } from '@/features/auth/api';
import { useSession } from '@/features/auth/session';
import { DEMO_ACCOUNTS } from '@/features/world/seed';
import type { TKey } from '@/i18n';
import { Button } from '@/ui/Button';
import { Chip } from '@/ui/Chip';
import { Section } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { useToast } from '@/ui/Toast';
import { useTheme } from '@/ui/theme';
import { space } from '@/ui/tokens';

/** 설정 맨 아래 "데모 도구": 계정 전환 · 데모 초기화. 모의 서버 빌드에서만 나온다. */
export function DemoToolsSection({ tools }: { tools: DemoTools }) {
  const { t } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const { profile } = useSession();
  const [busy, setBusy] = useState(false);
  const current = DEMO_ACCOUNTS.find((a) => a.id === profile?.id)?.key;

  return (
    <Section title={t('demo.tools.title')}>
      <View testID="demo-tools">
        <Text variant="callout" weight={700}>{t('demo.tools.account')}</Text>
        <View style={styles.chips}>
          {DEMO_ACCOUNTS.map((a) => (
            <Chip
              key={a.key}
              testID={`demo-account-${a.key}`}
              label={t(`demo.tools.${a.key}` as TKey)}
              selected={current === a.key}
              onPress={async () => {
                if (busy || current === a.key) return;
                setBusy(true);
                await tools.switchAccount(a.key);
                setBusy(false);
                router.replace('/');
              }}
            />
          ))}
        </View>
        <Text variant="caption" color="inkMuted">{t('demo.tools.note')}</Text>
      </View>
      <Text variant="caption" color="inkMuted">{t('demo.tools.resetBody')}</Text>
      <Button
        testID="demo-reset"
        variant="secondary"
        label={t('demo.tools.reset')}
        loading={busy}
        onPress={async () => {
          setBusy(true);
          await tools.reset();
          setBusy(false);
          toast.show(t('demo.tools.resetDone'));
          router.replace('/');
        }}
      />
    </Section>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2], marginVertical: space[3] },
});
