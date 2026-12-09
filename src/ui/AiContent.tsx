import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { AiBadge } from './AiBadge';
import { aiTextOf, type AiText } from './aiText';
import { Text } from './Text';
import { space, type TextVariant } from './tokens';

export interface AiContentProps {
  value: AiText;
  variant?: TextVariant;
  style?: StyleProp<ViewStyle>;
}

/**
 * AI가 만든 텍스트의 유일한 렌더러. 배지는 빼먹을 수 없다 — AiText는 평문처럼 그릴 수 없고,
 * 배지를 붙이는 곳이 여기 한 군데이기 때문이다. (ADR-011)
 */
export function AiContent({ value, variant = 'body', style }: AiContentProps) {
  return (
    <View style={[styles.wrap, style]}>
      <AiBadge kind={value.kind} />
      <Text variant={variant}>{aiTextOf(value)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { gap: space[2], alignItems: 'flex-start' } });
