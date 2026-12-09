import { useSession } from './session';
import { Button } from '@/ui/Button';
import { Sheet } from '@/ui/Sheet';
import { Text } from '@/ui/Text';
import { useTheme } from '@/ui/theme';

/** A-08: 미성년 그룹이 된 사용자에게 프로필을 마친 뒤 딱 한 번 보여 주는 안내. 불안을 주지 않는 톤. */
export function MinorNotice() {
  const { minorNoticePending, dismissMinorNotice, route } = useSession();
  const { t } = useTheme();
  return (
    <Sheet visible={minorNoticePending && route === '/(tabs)'} onClose={dismissMinorNotice} title={t('minor.title')} testID="minor-notice">
      <Text variant="body" color="inkMuted">{t('minor.body')}</Text>
      <Button testID="minor-notice-ok" label={t('minor.ok')} fullWidth onPress={dismissMinorNotice} />
    </Sheet>
  );
}
