import { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { DemoToolsSection } from '@/features/demo/DemoTools';
import { Ban, FileText, Lock, ShieldAlert, ShieldCheck } from 'lucide-react-native';
import { useSession } from '@/features/auth/session';
import { LegalSheet } from '@/features/consent/LegalSheet';
import { isAdminUid, openReportCount } from '@/features/world/safety';
import { useWorld } from '@/features/world/useWorld';
import { useSaveSettings } from '@/features/settings/useSaveSettings';
import type { TKey } from '@/i18n';
import { Button } from '@/ui/Button';
import { ListRow } from '@/ui/ListRow';
import { Screen, Section } from '@/ui/Screen';
import { SegmentedTabs } from '@/ui/SegmentedTabs';
import { Text } from '@/ui/Text';
import { useTheme } from '@/ui/theme';
import type { ThemeMode, UiLocale } from '@/ui/tokens';
import { space } from '@/ui/tokens';

/** A-04 · A-05 · G-07 설정: 테마 · 언어 · 리그 비표시 · 차단 목록(자리) · 개인정보 · 약관 · 로그아웃 · 앱 버전. */
export default function Settings() {
  const { t, c, mode, setMode, locale, setLocale } = useTheme();
  const router = useRouter();
  const { mode: sessionMode, profile, signOut, api } = useSession();
  const save = useSaveSettings();
  const [legal, setLegal] = useState<'terms' | 'privacy' | null>(null);
  const isUser = sessionMode === 'user';
  const { rev } = useWorld();

  return (
    <Screen testID="screen-settings" onBack={() => router.back()} title={t('settings.title')} contentStyle={styles.body}>

      <Section title={t('settings.display')}>
        <Text variant="callout" weight={700}>{t('theme.title')}</Text>
        <SegmentedTabs
          testID="theme-tabs"
          value={mode}
          onChange={(v: ThemeMode) => {
            setMode(v);
            void save({ theme: v });
          }}
          options={[
            { value: 'light', label: t('theme.light') },
            { value: 'dark', label: t('theme.dark') },
            { value: 'system', label: t('theme.system') },
          ]}
        />
        <Text variant="callout" weight={700} style={styles.gap}>{t('lang.title')}</Text>
        <SegmentedTabs
          testID="lang-tabs"
          value={locale}
          onChange={(v: UiLocale) => {
            setLocale(v);
            void save({ ui_language: v });
          }}
          options={[
            { value: 'ko', label: t('lang.ko') },
            { value: 'ja', label: t('lang.ja') },
          ]}
        />
        {!isUser ? <Text variant="caption" color="inkMuted">{t('settings.demoNote')}</Text> : null}
      </Section>

      {isUser ? (
        <Section>
          <View style={[styles.switchRow, { borderBottomColor: c.line }]}>
            <Text variant="callout" style={styles.flex}>{t('settings.hideLeague')}</Text>
            <Switch
              testID="hide-league"
              accessibilityLabel={t('settings.hideLeague')}
              value={profile?.hide_from_league ?? false}
              onValueChange={(v) => void save({ hide_from_league: v })}
              trackColor={{ false: c.inkMuted, true: c.ink }}
              thumbColor={profile?.hide_from_league ? c.paper : c.surface}
            />
          </View>
          <ListRow testID="settings-blocked" icon={Ban} title={t('settings.blocked')} chevron onPress={() => router.push('/settings/blocked')} />
          {isAdminUid(profile?.id ?? '') ? <ListRow testID="settings-admin" icon={ShieldAlert} title={t('settings.admin')} value={t('admin.count', { n: openReportCount(rev) })} chevron onPress={() => router.push('/admin')} /> : null}
          <ListRow testID="settings-privacy" icon={Lock} title={t('settings.privacy')} chevron onPress={() => router.push('/settings/privacy')} last />
        </Section>
      ) : null}

      <Section title={t('privacy.docs')}>
        <ListRow testID="settings-terms" icon={FileText} title={t('consent.terms')} chevron onPress={() => setLegal('terms')} />
        <ListRow testID="settings-privacy-policy" icon={ShieldCheck} title={t('consent.privacy')} chevron onPress={() => setLegal('privacy')} last />
      </Section>

      <Section>
        {isUser ? (
          <Button testID="settings-logout" label={t('settings.logout')} variant="secondary" fullWidth onPress={() => void signOut()} />
        ) : (
          <Button testID="settings-signup" label={t('settings.signupCta')} fullWidth onPress={() => void signOut()} />
        )}
        <Text variant="caption" color="inkMuted" align="center">
          {`${t('settings.version')} ${Constants.expoConfig?.version ?? '1.0.0'}`}
        </Text>
      </Section>

      {isUser && api.demoTools ? <DemoToolsSection tools={api.demoTools} /> : null}

      <LegalSheet kind={legal} title={t((legal === 'privacy' ? 'consent.privacy' : 'consent.terms') as TKey)} onClose={() => setLegal(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { gap: space[8] },
  gap: { marginTop: space[3] },
  flex: { flex: 1 },
  switchRow: { flexDirection: 'row', alignItems: 'center', minHeight: 56, borderBottomWidth: 1 },
});
