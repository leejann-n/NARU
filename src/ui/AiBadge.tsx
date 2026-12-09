import { StyleSheet, View } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import { aiLabelKey, type AiKind } from './aiText';
import { Text } from './Text';
import { useTheme } from './theme';
import { radius, space } from './tokens';

/** ✦ 스파클 + "AI 캐릭터 / AI 예시 / AI 교정 / AI 번역 / AI 초안". */
export function AiBadge({ kind }: { kind: AiKind }) {
  const { c, t } = useTheme();
  const label = t(aiLabelKey(kind));
  return (
    <View accessible accessibilityLabel={label} style={[styles.badge, { backgroundColor: c.surfaceSunken, borderColor: c.line }]}>
      <Sparkles size={12} strokeWidth={2} color={c.ai} />
      <Text variant="micro" color="ink">
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', gap: space[1], alignSelf: 'flex-start', paddingHorizontal: space[2], minHeight: 20, borderRadius: radius.pill, borderWidth: 1 },
});
