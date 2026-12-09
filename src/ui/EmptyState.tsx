import { StyleSheet, View } from 'react-native';
import { Button } from './Button';
import { Text } from './Text';
import { space } from './tokens';

export interface EmptyStateProps {
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
  testID?: string;
}

/** 큰 글자 한 줄 + 보조 한 줄 + 행동 버튼. 일러스트는 쓰지 않는다. */
export function EmptyState({ title, body, actionLabel, onAction, testID }: EmptyStateProps) {
  return (
    <View testID={testID} style={styles.wrap}>
      <Text variant="title1" align="center" accessibilityRole="header">
        {title}
      </Text>
      {body ? (
        <Text variant="body" color="inkMuted" align="center">
          {body}
        </Text>
      ) : null}
      {actionLabel && onAction ? <Button variant="secondary" label={actionLabel} onPress={onAction} style={styles.action} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', gap: space[2], paddingVertical: space[10], paddingHorizontal: space[6] },
  action: { marginTop: space[4], alignSelf: 'center' },
});
