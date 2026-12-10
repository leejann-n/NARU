import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { Text } from './Text';
import { useTheme } from './theme';
import { radius, space } from './tokens';

export interface ScoreBarItem {
  label: string;
  /** 0 ~ max */
  score: number;
}

function Bar({ item: raw, max }: { item: ScoreBarItem; max: number }) {
  const { c, t } = useTheme();
  const item = { ...raw, score: Math.max(0, Math.min(max, raw.score)) };
  const reduce = useReducedMotion();
  const w = useSharedValue(0);
  useEffect(() => {
    const target = Math.max(0, Math.min(1, item.score / max));
    w.value = reduce ? target : withTiming(target, { duration: 500 });
  }, [item.score, max, reduce, w]);
  const fill = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return (
    <View style={styles.row} accessible accessibilityLabel={`${item.label} ${t('score.point', { n: item.score })}`}>
      <Text variant="caption" color="inkMuted" style={styles.label}>
        {item.label}
      </Text>
      <View style={[styles.track, { backgroundColor: c.surfaceSunken, borderColor: c.line }]}>
        <Animated.View style={[styles.fill, { backgroundColor: c.primaryBg }, fill]} />
      </View>
      <Text variant="callout" align="right" style={styles.value}>
        {item.score.toFixed(1)}
      </Text>
    </View>
  );
}

/** 결과 화면 항목별 막대. */
export function ScoreBars({ items, max = 5 }: { items: readonly ScoreBarItem[]; max?: number }) {
  return (
    <View style={styles.wrap}>
      {items.map((it) => (
        <Bar key={it.label} item={it} max={max} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space[3] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  label: { width: 88 },
  track: { flex: 1, height: 10, borderRadius: radius.pill, borderWidth: 1, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
  value: { width: 36 },
});
