import { useRouter } from 'expo-router';
import { Bell } from 'lucide-react-native';
import { EmptyState } from '@/ui/EmptyState';
import { IconButton } from '@/ui/IconButton';
import { Screen } from '@/ui/Screen';
import { useTheme } from '@/ui/theme';

export default function Home() {
  const { t } = useTheme();
  const router = useRouter();
  return (
    <Screen title={t('screen.home.title')} tabs headerRight={<IconButton icon={Bell} label={t('a11y.notifications')} onPress={() => router.push('/notifications')} />}>
      <EmptyState title={t('screen.home.title')} body={t('placeholder.body')} />
    </Screen>
  );
}
