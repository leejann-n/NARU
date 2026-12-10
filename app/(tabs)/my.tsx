import { useRouter } from 'expo-router';
import { Bookmark, Settings } from 'lucide-react-native';
import { useSession } from '@/features/auth/session';
import { EmptyState } from '@/ui/EmptyState';
import { ListRow } from '@/ui/ListRow';
import { Screen, Section } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { useTheme } from '@/ui/theme';

/** 마이 탭: 세부는 P8. 지금은 인사 · 설정 진입. */
export default function My() {
  const { t } = useTheme();
  const router = useRouter();
  const { profile } = useSession();
  return (
    <Screen title={t('screen.my.title')} tabs>
      {profile ? (
        <Text variant="title2" testID="my-hello">
          {t('my.hello', { name: profile.nickname })}
        </Text>
      ) : null}
      <Section>
        <ListRow testID="my-saved" icon={Bookmark} title={t('my.saved')} chevron onPress={() => router.push('/saved')} />
        <ListRow testID="my-settings" icon={Settings} title={t('my.settings')} chevron onPress={() => router.push('/settings')} last />
      </Section>
      <EmptyState title={t('screen.my.title')} body={t('placeholder.body')} />
    </Screen>
  );
}
