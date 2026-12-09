import { StyleSheet, View } from 'react-native';
import { TriangleAlert } from 'lucide-react-native';
import { Button } from './Button';
import { Text } from './Text';
import { useTheme } from './theme';
import { icon, space } from './tokens';

export interface ErrorStateProps {
  title?: string;
  body?: string;
  onRetry?: () => void;
  testID?: string;
}

/** 다시 시도 버튼. 공포를 주지 않는 문구. 아이콘 + 글자로 알린다(색만 쓰지 않음). */
export function ErrorState({ title, body, onRetry, testID }: ErrorStateProps) {
  const { c, t } = useTheme();
  return (
    <View testID={testID} accessibilityRole="alert" style={styles.wrap}>
      <TriangleAlert size={28} strokeWidth={icon.stroke} color={c.danger} />
      <Text variant="title2" align="center">
        {title ?? t('state.error.title')}
      </Text>
      <Text variant="body" color="inkMuted" align="center">
        {body ?? t('state.error.body')}
      </Text>
      {onRetry ? <Button variant="secondary" label={t('common.retry')} onPress={onRetry} style={styles.action} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', gap: space[2], paddingVertical: space[10], paddingHorizontal: space[6] },
  action: { marginTop: space[4], alignSelf: 'center' },
});
