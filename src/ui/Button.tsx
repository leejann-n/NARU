import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { PressableScale } from './motion';
import { Text } from './Text';
import { useTheme } from './theme';
import { icon, radius, space } from './tokens';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  /** primary는 전체 폭이 기본. */
  fullWidth?: boolean;
  loading?: boolean;
  disabled?: boolean;
  icon?: LucideIcon;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** 주 버튼은 화면당 하나(검정 알약, 다크에서는 paper색 알약). */
export function Button({ label, onPress, variant = 'primary', fullWidth, loading, disabled, icon: Icon, style, testID }: ButtonProps) {
  const { c } = useTheme();
  const full = fullWidth ?? variant === 'primary';
  const inactive = disabled || loading;
  const bg = variant === 'primary' ? c.primaryBg : 'transparent';
  const border = variant === 'secondary' ? c.lineStrong : variant === 'danger' && full ? c.danger : 'transparent';
  const fg = variant === 'primary' ? c.primaryFg : variant === 'danger' ? c.dangerText : c.ink;
  const textColor = variant === 'primary' ? 'primaryFg' : variant === 'danger' ? 'dangerText' : 'ink';
  return (
    <PressableScale
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={onPress}
      style={[styles.base, full && styles.full, { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.4 : 1 }, style]}
    >
      <View style={styles.inner}>
        {loading ? <ActivityIndicator size="small" color={fg} /> : Icon ? <Icon size={18} strokeWidth={icon.stroke} color={fg} /> : null}
        <Text variant="callout" color={textColor}>
          {label}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 52, minWidth: 44, borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: space[6], alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
  full: { alignSelf: 'stretch' },
  inner: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
});
