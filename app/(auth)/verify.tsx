import { StyleSheet } from 'react-native';
import { useSession } from '@/features/auth/session';
import { Button } from '@/ui/Button';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { useTheme } from '@/ui/theme';
import { space } from '@/ui/tokens';

/** 로그인은 됐지만 이메일 인증 전인 계정: 인증 메일 안내 (프로필 작성은 인증 뒤에). */
export default function Verify() {
  const { t } = useTheme();
  const { user, signOut } = useSession();
  return (
    <Screen testID="screen-verify" title={t('verify.title')} contentStyle={styles.body}>
      <Text variant="body" color="inkMuted">
        {user?.email ? t('verify.body', { email: user.email }) : t('verify.bodyNoEmail')}
      </Text>
      <Button label={t('verify.other')} variant="secondary" fullWidth onPress={() => void signOut()} />
    </Screen>
  );
}

const styles = StyleSheet.create({ body: { gap: space[5] } });
