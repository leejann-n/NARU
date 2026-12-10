import { StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { PressableScale, type PressableScaleProps } from './motion';
import { useTheme } from './theme';
import { layout, radius, shared } from './tokens';

export interface CardProps extends ViewProps {
  /** 카드 안쪽 여백: 기본 16, large는 20. */
  large?: boolean;
  /** 신조어 카드 리스트 같은 분위기 전환용 다크 면. */
  inverted?: boolean;
  /** 주면 눌리는 카드(스케일 + 햅틱). */
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  pressProps?: Omit<PressableScaleProps, 'onPress' | 'style' | 'children'>;
}

export function Card({ large, inverted, onPress, style, children, pressProps, accessibilityLabel, ...rest }: CardProps) {
  const { c } = useTheme();
  const base: ViewStyle = {
    backgroundColor: inverted ? shared.darkCard : c.surface,
    borderColor: inverted ? shared.darkCardLine : c.line,
    padding: large ? layout.cardPadLarge : layout.cardPad,
  };
  if (onPress) {
    return (
      <PressableScale testID={rest.testID} accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={[styles.card, base, style]} {...pressProps}>
        {children}
      </PressableScale>
    );
  }
  return (
    <View {...rest} style={[styles.card, base, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ card: { borderRadius: radius.card, borderWidth: 1 } });
