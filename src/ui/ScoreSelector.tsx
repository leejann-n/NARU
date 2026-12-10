import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { useEffect } from 'react';
import { haptics } from '@/lib/haptics';
import { PressableScale } from './motion';
import { Text } from './Text';
import { useTheme } from './theme';
import { motion } from './tokens';

export interface ScoreSelectorProps {
  value: number | null;
  onChange: (n: number) => void;
  /** 접근성 라벨 접두 (예: "발음") */
  label?: string;
  max?: number;
  /** 한 줄 안에 넣는 작은 원(36, 터치 영역은 44 유지) */
  compact?: boolean;
}

function Dot({ n, selected, onChange, label, compact }: { n: number; selected: boolean; onChange: (n: number) => void; label?: string; compact?: boolean }) {
  const { c, t } = useTheme();
  const reduce = useReducedMotion();
  const s = useSharedValue(1);
  useEffect(() => {
    if (selected && !reduce) {
      s.value = motion.selectFrom;
      s.value = withSpring(1, motion.pressSpring);
    }
  }, [selected, reduce, s]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <PressableScale
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label ? `${label} ${t('score.select', { n })}` : t('score.select', { n })}
      haptic={false}
      onPress={() => {
        haptics.selection();
        onChange(n);
      }}
      style={styles.hit}
    >
      <Animated.View style={[styles.dot, compact && styles.small, { backgroundColor: selected ? c.primaryBg : c.surface, borderColor: selected ? c.primaryBg : c.lineStrong }, anim]}>
        <Text variant="callout" color={selected ? 'primaryFg' : 'ink'}>
          {n}
        </Text>
      </Animated.View>
    </PressableScale>
  );
}

/** 1~5 원형 버튼 줄. 선택 원이 0.9 → 1.0으로 채워진다. */
export function ScoreSelector({ value, onChange, label, max = 5, compact }: ScoreSelectorProps) {
  return (
    <View accessibilityRole="radiogroup" style={styles.row}>
      {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
        <Dot key={n} n={n} selected={value === n} onChange={onChange} label={label} compact={compact} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', flex: 1 },
  hit: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  small: { width: 36, height: 36, borderRadius: 18 },
  dot: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
