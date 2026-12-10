import { Platform } from 'react-native';
import { AdminScreen } from '@/features/safety/AdminScreen';
import { EmptyState } from '@/ui/EmptyState';
import { Screen } from '@/ui/Screen';
import { useTheme } from '@/ui/theme';

// 관리자 화면은 웹 전용 (S-08).
export default function Admin() {
  const { t } = useTheme();
  if (Platform.OS !== 'web') {
    return (
      <Screen title={t('screen.admin.title')}>
        <EmptyState title={t('screen.admin.title')} body={t('screen.admin.webOnly')} />
      </Screen>
    );
  }
  return <AdminScreen />;
}
