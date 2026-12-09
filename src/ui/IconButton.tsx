import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { PressableScale } from './motion';
import { useTheme } from './theme';
import { icon, layout, shared } from './tokens';

export interface IconButtonProps {
  icon: LucideIcon;
  /** 아이콘 버튼은 접근성 라벨이 필수(ko/ja). */
  label: string;
  onPress?: () => void;
  /** 안 읽은 알림 점 등. */
  dot?: boolean;
  /** 그라데이션(리그) 위: 흰 아이콘. */
  onGradient?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function IconButton({ icon: Icon, label, onPress, dot, onGradient, style, testID }: IconButtonProps) {
  const { c } = useTheme();
  return (
    <PressableScale testID={testID} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4} style={[styles.box, style]}>
      <View>
        <Icon size={icon.size} strokeWidth={icon.stroke} color={onGradient ? shared.white : c.ink} />
        {dot ? <View style={[styles.dot, { backgroundColor: c.danger, borderColor: c.paper }]} /> : null}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  box: { width: layout.touch, height: layout.touch, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 1, right: 1, width: 9, height: 9, borderRadius: 5, borderWidth: 1.5 },
});
