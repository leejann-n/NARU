import { StyleSheet, View } from 'react-native';
import { Text } from '@/ui/Text';
import { useTheme } from '@/ui/theme';
import { space } from '@/ui/tokens';

/** 프로필 진행 막대 2칸. 색만 쓰지 않고 "1 / 2" 글자도 함께 둔다. */
export function StepBar({ step }: { step: 1 | 2 }) {
  const { c, t } = useTheme();
  return (
    <View style={styles.wrap} accessible accessibilityLabel={t('profile.step', { n: step })}>
      <View style={styles.bars}>
        {[1, 2].map((i) => (
          <View key={i} style={[styles.bar, { backgroundColor: i <= step ? c.primaryBg : c.lineStrong }]} />
        ))}
      </View>
      <Text variant="micro" color="inkMuted">{t('profile.step', { n: step })}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space[1] },
  bars: { flexDirection: 'row', gap: space[2] },
  bar: { flex: 1, height: 4, borderRadius: 2 },
});
