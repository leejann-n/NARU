import { Platform } from 'react-native';
import { EmptyState } from '@/ui/EmptyState';
import { Placeholder } from '@/ui/Placeholder';
import { Screen } from '@/ui/Screen';
import { useTheme } from '@/ui/theme';

// 관리자 화면은 웹 전용 (S-08, P11에서 채운다).
export default function Admin() {
  const { t } = useTheme();
  if (Platform.OS !== 'web') {
    return (
      <Screen title={t('screen.admin.title')}>
        <EmptyState title={t('screen.admin.title')} body={t('screen.admin.webOnly')} />
      </Screen>
    );
  }
  return <Placeholder titleKey="screen.admin.title" />;
}
