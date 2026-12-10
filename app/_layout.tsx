import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack, usePathname, useRouter, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { isPathAllowed } from '@/core/onboarding';
import { MinorNotice } from '@/features/auth/MinorNotice';
import { SessionProvider, useSession } from '@/features/auth/session';
import { WorldWatcher } from '@/features/world/WorldWatcher';
import { DemoGateProvider } from '@/features/demo/DemoGate';
import { AppFrame } from '@/ui/AppFrame';
import { DemoContext, RestrictedContext } from '@/ui/demo';
import { Text } from '@/ui/Text';
import { ToastProvider } from '@/ui/Toast';
import { ThemeProvider, useTheme } from '@/ui/theme';

/** 세션 상태에 맞지 않는 화면은 열지 않고 알맞은 곳으로 보낸다 (로그인 → 동의 → 프로필 → 홈). 서버가 최종 판정 — 이건 화면 흐름. */
function Gate() {
  const { c, t } = useTheme();
  const { loading, route, mode, profile } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const allowed = !loading && isPathAllowed(route, pathname);

  useEffect(() => {
    if (!loading && !allowed) router.replace(route as Href);
  }, [loading, allowed, route, router]);

  return (
    <DemoContext.Provider value={mode === 'demo'}>
      <RestrictedContext.Provider value={profile?.status === 'restricted'}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.paper }, animation: 'fade' }} />
      {!allowed ? (
        <View style={[StyleSheet.absoluteFill, styles.splash, { backgroundColor: c.paper }]} accessibilityLabel={t('splash.loading')}>
          <Text variant="wordmark">NARU</Text>
        </View>
      ) : null}
      <MinorNotice />
      <WorldWatcher />
      </RestrictedContext.Provider>
    </DemoContext.Provider>
  );
}

function Shell() {
  const { name } = useTheme();
  return (
    <AppFrame>
      <StatusBar style={name === 'dark' ? 'light' : 'dark'} />
      <SessionProvider>
        <DemoGateProvider>
          <Gate />
        </DemoGateProvider>
      </SessionProvider>
    </AppFrame>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <Shell />
      </ToastProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  splash: { alignItems: 'center', justifyContent: 'center' },
});
