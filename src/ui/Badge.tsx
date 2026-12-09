import { StyleSheet, View } from 'react-native';
import { Text } from './Text';
import { useTheme } from './theme';
import { radius, space } from './tokens';

export type BadgeKind = 'level' | 'flag' | 'demo' | 'count';

export interface BadgeProps {
  kind: BadgeKind;
  label: string;
  /** flag: 국기 이모지 등 앞 글자 */
  prefix?: string;
}

/** 작고 정확하게. 색만으로 구분하지 않고 글자를 항상 함께 둔다. */
export function Badge({ kind, label, prefix }: BadgeProps) {
  const { c } = useTheme();
  const isCount = kind === 'count';
  const bg = isCount ? c.primaryBg : c.surfaceSunken;
  const border = kind === 'demo' ? c.inkMuted : isCount ? c.primaryBg : c.line;
  return (
    <View accessible accessibilityLabel={label} style={[styles.badge, { backgroundColor: bg, borderColor: border }]}>
      {kind === 'demo' ? <View style={[styles.dot, { backgroundColor: c.inkMuted }]} /> : null}
      <Text variant="micro" color={isCount ? 'primaryFg' : 'ink'}>
        {prefix ? `${prefix} ${label}` : label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', gap: space[1], alignSelf: 'flex-start', paddingHorizontal: space[2], minHeight: 20, borderRadius: radius.pill, borderWidth: 1 },
  dot: { width: 6, height: 6, borderRadius: 3 },
});
