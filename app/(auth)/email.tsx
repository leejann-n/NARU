import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check, Circle } from 'lucide-react-native';
import { passwordHints } from '@/core/onboarding';
import { validateEmail, validatePassword } from '@/core/auth';
import { AuthError } from '@/features/auth/api';
import { LangToggle } from '@/features/auth/LangToggle';
import { useSession } from '@/features/auth/session';
import type { TKey } from '@/i18n';
import { Button } from '@/ui/Button';
import { Screen } from '@/ui/Screen';
import { SegmentedTabs } from '@/ui/SegmentedTabs';
import { Text } from '@/ui/Text';
import { TextField } from '@/ui/TextField';
import { TopBar } from '@/ui/TopBar';
import { useTheme } from '@/ui/theme';
import { space } from '@/ui/tokens';

type Tab = 'signIn' | 'signUp';
type View_ = 'form' | 'sent' | 'reset' | 'resetSent';

/** A-06 이메일: 로그인 · 가입(비밀번호 8자+ 영문 · 숫자) → 인증 메일 안내 → 로그인 / 비밀번호 재설정. */
export default function EmailAuth() {
  const { t } = useTheme();
  const router = useRouter();
  const { api, refresh } = useSession();
  const [tab, setTab] = useState<Tab>('signIn');
  const [view, setView] = useState<View_>('form');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const hints = passwordHints(password);
  const showError = (e: unknown) => setError(t(`auth.err.${e instanceof AuthError ? e.code : 'unknown'}` as TKey));

  const submit = async () => {
    setError(null);
    if (!validateEmail(email).ok) return setError(t('auth.err.invalid_email'));
    if (tab === 'signUp' && !validatePassword(password).ok) return setError(t('auth.err.weak_password'));
    setBusy(true);
    try {
      if (tab === 'signUp') {
        const r = await api.signUpEmail(email.trim(), password);
        if (r.needsVerification) setView('sent');
        else await refresh();
      } else {
        await api.signInEmail(email.trim(), password);
        await refresh();
      }
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
    }
  };

  const sendReset = async () => {
    setError(null);
    if (!validateEmail(email).ok) return setError(t('auth.err.invalid_email'));
    setBusy(true);
    try {
      await api.resetPassword(email.trim());
      setView('resetSent');
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
    }
  };

  const backToSignIn = () => {
    setTab('signIn');
    setView('form');
    setError(null);
  };

  if (view === 'sent' || view === 'resetSent') {
    return (
      <Screen testID="screen-email-sent" title={t(view === 'sent' ? 'verify.title' : 'auth.email.resetTitle')} contentStyle={styles.body}>
        <Text variant="body" color="inkMuted" testID="email-sent-body">
          {view === 'sent' ? t('verify.body', { email }) : t('auth.email.resetSent')}
        </Text>
        <Button testID="email-sent-login" label={t(view === 'sent' ? 'verify.toLogin' : 'auth.email.backToLogin')} fullWidth onPress={backToSignIn} />
      </Screen>
    );
  }

  const reset = view === 'reset';
  return (
    <Screen testID="screen-email" title={t(reset ? 'auth.email.resetTitle' : 'auth.email.title')} contentStyle={styles.body}>
      <TopBar onBack={() => (reset ? setView('form') : router.back())} right={<LangToggle />} />
      {reset ? <Text variant="body" color="inkMuted">{t('auth.email.resetBody')}</Text> : null}
      {!reset ? (
        <SegmentedTabs
          testID="email-tabs"
          value={tab}
          onChange={(v) => {
            setTab(v);
            setError(null);
          }}
          options={[
            { value: 'signIn', label: t('auth.email.signIn') },
            { value: 'signUp', label: t('auth.email.signUp') },
          ]}
        />
      ) : null}
      <View style={styles.form}>
        <TextField testID="email-input" label={t('auth.email.emailLabel')} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
        {!reset ? (
          <TextField
            testID="password-input"
            label={t('auth.email.passwordLabel')}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoComplete={tab === 'signUp' ? 'new-password' : 'current-password'}
          />
        ) : null}
        {!reset && tab === 'signUp' ? (
          <View style={styles.hints} testID="password-hints">
            {(['length', 'letter', 'digit'] as const).map((k) => (
              <Hint key={k} ok={hints[k]} label={t(`auth.pw.${k}` as TKey)} />
            ))}
          </View>
        ) : null}
        {error ? (
          <Text variant="caption" color="dangerText" accessibilityRole="alert" testID="auth-error">
            {error}
          </Text>
        ) : null}
      </View>
      <View style={styles.actions}>
        {reset ? (
          <Button testID="reset-send" label={t('auth.email.resetSend')} fullWidth loading={busy} onPress={() => void sendReset()} />
        ) : (
          <Button testID="email-submit" label={t(tab === 'signIn' ? 'auth.email.submitSignIn' : 'auth.email.submitSignUp')} fullWidth loading={busy} onPress={() => void submit()} />
        )}
        {!reset && tab === 'signIn' ? (
          <Button testID="email-forgot" label={t('auth.email.forgot')} variant="ghost" fullWidth onPress={() => { setView('reset'); setError(null); }} />
        ) : null}
      </View>
    </Screen>
  );
}

function Hint({ ok, label }: { ok: boolean; label: string }) {
  const { c } = useTheme();
  const Icon = ok ? Check : Circle;
  return (
    <View style={styles.hint}>
      <Icon size={14} strokeWidth={2.2} color={ok ? c.successText : c.inkMuted} />
      <Text variant="caption" color={ok ? 'successText' : 'inkMuted'}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: space[5] },
  form: { gap: space[4] },
  hints: { flexDirection: 'row', gap: space[4], flexWrap: 'wrap' },
  hint: { flexDirection: 'row', alignItems: 'center', gap: space[1] },
  actions: { gap: space[2] },
});
