import { StyleSheet } from 'react-native';
import { PressableScale } from './motion';
import { Text } from './Text';
import { useTheme } from './theme';
import { radius, space } from './tokens';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  testID?: string;
}

/** 관심사 · 카테고리 · 연령대. 선택 시 검정(다크에서는 paper색). */
export function Chip({ label, selected, onPress, testID }: ChipProps) {
  const { c } = useTheme();
  return (
    <PressableScale
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      aria-pressed={!!selected}   // 켜고 끄는 버튼: 웹 보조기기에 상태가 전달된다
      accessibilityLabel={label}
      haptic="selection"
      onPress={onPress}
      style={[styles.chip, { backgroundColor: selected ? c.primaryBg : c.surfaceSunken, borderColor: selected ? c.primaryBg : c.lineStrong }]}
    >
      <Text variant="caption" color={selected ? 'primaryFg' : 'ink'}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: { minHeight: 36, paddingHorizontal: space[4], borderRadius: radius.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center', alignSelf: 'flex-start' },
});
