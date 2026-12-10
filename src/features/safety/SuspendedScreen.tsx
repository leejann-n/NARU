import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ban } from 'lucide-react-native';
import type { TKey } from '@/i18n';
import { useSession } from '@/features/auth/session';
import { DemoToolsSection } from '@/features/demo/DemoTools';
import { appealOf, markOf, submitAppeal } from '@/features/world/safety';
import { useMe } from '@/features/world/useMe';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Screen } from '@/ui/Screen';
import { DeleteAccountSheet } from './DeleteAccountSheet';
import { Text } from '@/ui/Text';
import { TextField } from '@/ui/TextField';
import { useTheme } from '@/ui/theme';
import { APPEAL_MAX_CHARS } from '@/core/constants';
import { icon, space } from '@/ui/tokens';

/** S-07 정지 · 영구 정지 전체 화면: 사유 · 해제일 · 이의 제기 1회. (제한 restricted는 화면 위 배너로 알린다.) */
export function SuspendedScreen() {
  const { t, c, locale } = useTheme();
  const { profile, signOut, api, refresh } = useSession();
  const me = useMe();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [askDelete, setAskDelete] = useState(false);
  const uid = profile?.id ?? '';
  const mark = me.ready ? markOf(uid, me.rev) : null;
  const appeal = me.ready ? appealOf(uid, me.rev) : undefined;
  const banned = (profile?.status ?? mark?.status) === 'banned';
  const until = profile?.suspended_until ?? mark?.until ?? null;

  // 이의 제기가 받아들여져 상태가 풀렸으면 다시 이용하게 한다.
  const lifted = !!mark && mark.status === 'active' && profile?.status !== 'active';
  useEffect(() => {
    if (lifted) void refresh();
  }, [lifted, refresh]);

  const date = until ? new Date(until).toLocaleDateString(locale === 'ja' ? 'ja-JP' : 'ko-KR', { year: 'numeric', month: 'long', day: 'numeric' }) : null;
  const send = () => {
    const r = submitAppeal(uid, text);
    if (!r.ok) setError(t('report.err.generic'));
  };

  return (
    <Screen testID="screen-suspended" title={banned ? t('suspended.title.banned') : t('suspended.title.suspended')}>
      <View style={styles.icon}><Ban size={40} strokeWidth={icon.stroke} color={c.dangerText} /></View>
      <Card testID="suspended-info" style={styles.info}>
        <View style={styles.line}>
          <Text variant="caption" color="inkMuted" style={styles.label}>{t('suspended.reason')}</Text>
          <Text variant="callout" style={styles.flex}>{mark?.reason ? t(`reason.${mark.reason}` as TKey) : t('suspended.body')}</Text>
        </View>
        <View style={styles.line}>
          <Text variant="caption" color="inkMuted" style={styles.label}>{t('suspended.until')}</Text>
          <Text variant="callout" style={styles.flex}>{banned || !date ? t('suspended.untilNone') : date}</Text>
        </View>
      </Card>

      <View style={styles.stack}>
        <Text variant="title2">{t('suspended.appeal.title')}</Text>
        {appeal ? (
          <Text testID="appeal-status" variant="body" color="inkMuted">
            {appeal.status === 'open' ? t('suspended.appeal.sent') : appeal.status === 'accepted' ? t('suspended.appeal.accepted') : t('suspended.appeal.rejected')}
          </Text>
        ) : (
          <>
            <TextField testID="appeal-input" label={t('suspended.appeal.title')} placeholder={t('suspended.appeal.ph')} value={text} onChangeText={(v) => { setText(v); setError(''); }} maxLength={APPEAL_MAX_CHARS} multiline />
            {error ? <Text variant="caption" color="dangerText">{error}</Text> : null}
            <Button testID="appeal-send" label={t('suspended.appeal.send')} fullWidth disabled={!text.trim()} onPress={send} />
          </>
        )}
      </View>

      <View style={styles.actions}>
        <Button testID="suspended-logout" variant="secondary" fullWidth label={t('suspended.signOut')} onPress={() => void signOut()} />
        <Button testID="suspended-delete" variant="danger" fullWidth label={t('settings.deleteAccount')} onPress={() => setAskDelete(true)} />
      </View>
      <DeleteAccountSheet visible={askDelete} onClose={() => setAskDelete(false)} />
      {api.demoTools ? <DemoToolsSection tools={api.demoTools} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  icon: { alignItems: 'center' },
  info: { gap: space[3] },
  line: { flexDirection: 'row', alignItems: 'baseline', gap: space[3] },
  actions: { gap: space[3] },
  label: { width: 64 },
  flex: { flex: 1 },
  stack: { gap: space[3] },
});
