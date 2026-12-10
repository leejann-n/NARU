import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Check, ChevronRight, type LucideIcon } from 'lucide-react-native';
import { PressableScale } from './motion';
import { Text } from './Text';
import { useTheme } from './theme';
import { icon, layout, radius, space } from './tokens';

export interface ListRowProps {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  /** 오른쪽: 값 글자 / › / 완료 체크 */
  value?: string;
  chevron?: boolean;
  done?: boolean;
  onPress?: () => void;
  last?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function ListRow({ title, subtitle, icon: Icon, value, chevron, done, onPress, last, style, testID }: ListRowProps) {
  const { c } = useTheme();
  /** 눌러서 이동하는 행은 기본으로 › 를 붙인다. */
  const showChevron = chevron ?? (!!onPress && !done);
  const body = (
    <>
      {Icon ? (
        <View style={[styles.iconWrap, { backgroundColor: c.surfaceSunken }]}>
          <Icon size={icon.size - 4} strokeWidth={icon.stroke} color={c.ink} />
        </View>
      ) : null}
      <View style={styles.texts}>
        <Text variant="callout" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" color="inkMuted" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text variant="caption" color="inkMuted">
          {value}
        </Text>
      ) : null}
      {done ? <Check size={18} strokeWidth={2.5} color={c.success} /> : null}
      {showChevron ? <ChevronRight size={18} strokeWidth={icon.stroke} color={c.inkMuted} /> : null}
    </>
  );
  const rowStyle = [styles.row, !last && { borderBottomWidth: 1, borderBottomColor: c.line }, style];
  if (onPress) {
    return (
      <PressableScale testID={testID} accessibilityRole="button" accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title} onPress={onPress} style={rowStyle}>
        {body}
      </PressableScale>
    );
  }
  return (
    <View testID={testID} style={rowStyle}>
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[3] },
  iconWrap: { width: layout.touch - 4, height: layout.touch - 4, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  texts: { flex: 1, gap: 2 },
});
