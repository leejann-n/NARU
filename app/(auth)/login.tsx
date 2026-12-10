import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AuthError } from '@/features/auth/api';
import { LangToggle } from '@/features/auth/LangToggle';
import { useSession } from '@/features/auth/session';
import { Badge } from '@/ui/Badge';
import { Button } from '@/ui/Button';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { TopBar } from '@/ui/TopBar';
import { useTheme } from '@/ui/theme';
import { space } from '@/ui/tokens';
import type { TKey } from '@/i18n';

/** A-06 로그인: 워드마크 · 카피 · Apple(검정) · Google(테두리) · 이메일(링크) · 테스트 계정으로 둘러보기. */
export default function Login() {
  const { t } = useTheme();
  const router = useRouter();
  const { api, enterDemo, refresh } = useSession();
  const [busy, setBusy] = useState<'apple' | 'google' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const social = async (p: 'apple' | 'google') => {
    setBusy(p);
    setError(null);
    try {
      await api.signInProvider(p);
      await refresh();
    } catch (e) {
      const code = e instanceof AuthError ? e.code : 'unknown';
      setError(t(`auth.err.${code}` as TKey));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen testID="screen-login" scroll={false} contentStyle={styles.body}>
      <TopBar right={<LangToggle />} />
      <View style={styles.brand}>
        <Text variant="wordmark" accessibilityRole="header">
          NARU
        </Text>
        <Text variant="title2" color="inkMuted" lang="ja">
          {t('auth.wordmarkSub')}
        </Text>
        <Text variant="body" color="inkMuted" style={styles.tagline}>
          {t('screen.auth.tagline')}
        </Text>
      </View>
      <View style={styles.actions}>
        {process.env.EXPO_PUBLIC_NARU_MOCK === '1' ? (
          <View style={styles.pill}>
            <Badge kind="demo" label={t('auth.demoPill')} />
          </View>
        ) : null}
        <Button testID="login-apple" label={t('auth.apple')} fullWidth loading={busy === 'apple'} disabled={busy !== null} onPress={() => void social('apple')} />
        <Button testID="login-google" label={t('auth.google')} variant="secondary" fullWidth loading={busy === 'google'} disabled={busy !== null} onPress={() => void social('google')} />
        {error ? (
          <Text variant="caption" color="dangerText" accessibilityRole="alert" align="center">
            {error}
          </Text>
        ) : null}
        <Button testID="login-email" label={t('auth.email')} variant="ghost" fullWidth onPress={() => router.push('/email')} />
      </View>
      <View style={styles.demo}>
        <Button testID="login-demo" label={t('auth.demo')} variant="ghost" onPress={enterDemo} style={styles.demoBtn} />
        <Text variant="caption" color="inkMuted" align="center">
          {t('auth.demoHint')}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { gap: space[8] },
  brand: { alignItems: 'center', gap: space[1], paddingTop: space[10] },
  tagline: { marginTop: space[4] },
  actions: { gap: space[3] },
  pill: { flexDirection: 'row', justifyContent: 'center', marginBottom: space[1] },
  demo: { alignItems: 'center', gap: space[1] },
  demoBtn: { alignSelf: 'center' },
});
