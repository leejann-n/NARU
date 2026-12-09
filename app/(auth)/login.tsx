import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { useTheme } from '@/ui/theme';

export default function Login() {
  const { t } = useTheme();
  return (
    <Screen>
      <Text variant="display">{t('screen.auth.title')}</Text>
      <Text variant="body" color="inkMuted">
        {t('screen.auth.tagline')}
      </Text>
    </Screen>
  );
}
