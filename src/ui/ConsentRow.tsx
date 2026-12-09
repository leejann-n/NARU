import { StyleSheet, View } from 'react-native';
import { Check, ChevronRight } from 'lucide-react-native';
import { Badge } from './Badge';
import { PressableScale } from './motion';
import { Text } from './Text';
import { useTheme } from './theme';
import { icon, radius, space } from './tokens';

export interface ConsentRowProps {
  label: string;
  checked: boolean;
  required?: boolean;
  onToggle: () => void;
  /** 주면 "전문 보기 ›"가 보인다. */
  onView?: () => void;
  /** 맨 위 "전체 동의" 큰 행 */
  large?: boolean;
  testID?: string;
}

export function ConsentRow({ label, checked, required, onToggle, onView, large, testID }: ConsentRowProps) {
  const { c, t } = useTheme();
  return (
    <View style={[styles.row, large && styles.large, large && { backgroundColor: c.surfaceSunken, borderColor: c.line }]}>
      <PressableScale
        testID={testID}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        aria-checked={checked}
        accessibilityLabel={`${label}, ${required ? t('consent.required') : t('consent.optional')}`}
        haptic="selection"
        onPress={onToggle}
        style={styles.main}
      >
        <View style={[styles.box, { backgroundColor: checked ? c.primaryBg : 'transparent', borderColor: checked ? c.primaryBg : c.inkMuted }]}>
          {checked ? <Check size={14} strokeWidth={3} color={c.primaryFg} /> : null}
        </View>
        {!large ? (
          <View>
            <Badge kind="flag" label={required ? t('consent.required') : t('consent.optional')} />
          </View>
        ) : null}
        <Text variant={large ? 'callout' : 'body'} style={styles.label}>
          {label}
        </Text>
      </PressableScale>
      {onView ? (
        <PressableScale accessibilityRole="button" accessibilityLabel={`${label} ${t('consent.view')}`} onPress={onView} style={styles.view}>
          <Text variant="caption" color="inkMuted">
            {t('consent.view')}
          </Text>
          <ChevronRight size={16} strokeWidth={icon.stroke} color={c.inkMuted} />
        </PressableScale>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 52 },
  large: { minHeight: 60, paddingHorizontal: space[4], borderRadius: radius.input, borderWidth: 1 },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 44 },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1 },
  view: { minHeight: 44, flexDirection: 'row', alignItems: 'center', paddingLeft: space[2] },
});
