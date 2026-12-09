import { useAsync } from '@/lib/useAsync';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, Mic } from 'lucide-react-native';
import { useSession } from '@/features/auth/session';
import { useDemoGuard } from '@/features/demo/DemoGate';
import { Card } from '@/ui/Card';
import { Button } from '@/ui/Button';
import { EmptyState } from '@/ui/EmptyState';
import { ErrorState } from '@/ui/ErrorState';
import { IconButton } from '@/ui/IconButton';
import { ListRow } from '@/ui/ListRow';
import { Screen, Section } from '@/ui/Screen';
import { Skeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';
import { useTheme } from '@/ui/theme';
import { space } from '@/ui/tokens';

interface DemoHomeData {
  daily: { language: 'ko' | 'ja'; text: string; meaning_ko: string; meaning_ja: string }[];
  missions: { id: string; situation_ko: string; situation_ja: string }[];
}

/** A-09 둘러보기 홈: `demo_browse('home')`로 읽기만 한다. 녹음 · 답변을 누르면 가입 유도 시트만 뜬다. */
function DemoHome() {
  const { t, locale } = useTheme();
  const { api } = useSession();
  const guard = useDemoGuard();
  const q = useAsync(async () => (await api.demoBrowse('home')) as unknown as DemoHomeData, []);
  const data = q.data;
  const failed = q.failed;
  const load = q.reload;

  if (failed) return <ErrorState title={t('demo.home.error')} onRetry={load} />;
  if (!data) {
    return (
      <View style={styles.skeleton} accessibilityLabel={t('demo.home.loading')}>
        <Skeleton height={120} />
        <Skeleton height={56} />
        <Skeleton height={56} />
      </View>
    );
  }
  const sentence = data.daily[0];
  return (
    <>
      <Section title={t('demo.home.sentence')}>
        {sentence ? (
          <Card large>
            <Text variant="title1" lang={sentence.language} testID="demo-sentence">{sentence.text}</Text>
            <Text variant="body" color="inkMuted">{locale === 'ja' ? sentence.meaning_ja : sentence.meaning_ko}</Text>
            <Button testID="demo-record" label={t('demo.home.practice')} icon={Mic} onPress={() => guard('record')} />
          </Card>
        ) : (
          <EmptyState title={t('state.empty.title')} body={t('state.empty.body')} />
        )}
      </Section>
      <Section title={t('demo.home.missions')}>
        <View>
          {data.missions.map((m, i) => (
            <ListRow key={m.id} testID={`demo-mission-${i}`} title={locale === 'ja' ? m.situation_ja : m.situation_ko} chevron last={i === data.missions.length - 1} onPress={() => guard('answer')} />
          ))}
        </View>
      </Section>
    </>
  );
}

export default function Home() {
  const { t } = useTheme();
  const router = useRouter();
  const { mode } = useSession();
  return (
    <Screen testID="screen-home" title={t('screen.home.title')} tabs headerRight={<IconButton icon={Bell} label={t('a11y.notifications')} onPress={() => router.push('/notifications')} />}>
      {mode === 'demo' ? <DemoHome /> : <EmptyState title={t('screen.home.title')} body={t('placeholder.body')} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  skeleton: { gap: space[3] },
});
