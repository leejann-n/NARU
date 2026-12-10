import { useState } from 'react';
import { useSession } from '@/features/auth/session';
import { Button } from '@/ui/Button';
import { Sheet } from '@/ui/Sheet';
import { Text } from '@/ui/Text';
import { TextField } from '@/ui/TextField';
import { useTheme } from '@/ui/theme';

/** S-04 계정 삭제: 닉네임을 똑같이 입력해야 버튼이 켜진다 → 삭제(음성 · 기록) → 로그인 화면. 증거 사본은 법령에 따라 따로 보관된다. */
export function DeleteAccountSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useTheme();
  const { api, profile, refresh } = useSession();
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const name = profile?.nickname ?? '';

  const run = async () => {
    setBusy(true);
    setError('');
    try {
      await api.deleteMyAccount();
      onClose();
      await refresh();
    } catch {
      setError(t('delete.failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={t('delete.title')} testID="delete-account-sheet">
      <Text variant="body" color="inkMuted">{t('delete.body', { name })}</Text>
      <TextField testID="delete-input" label={t('delete.input')} value={typed} onChangeText={setTyped} autoCapitalize="none" />
      <Text variant="caption" color="inkMuted">{t('delete.evidence')}</Text>
      {error ? <Text variant="caption" color="dangerText" accessibilityLiveRegion="polite">{error}</Text> : null}
      <Button testID="delete-confirm" variant="danger" fullWidth label={t('delete.confirm')} loading={busy} disabled={typed.trim() !== name || !name} onPress={() => void run()} />
      <Button variant="ghost" fullWidth label={t('common.cancel')} onPress={onClose} />
    </Sheet>
  );
}
