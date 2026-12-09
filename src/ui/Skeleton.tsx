import { useEffect } from 'react';
import { type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useTheme } from './theme';
import { radius } from './tokens';

export interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  round?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** 모든 목록 · 카드 로딩. 은은한 맥동(reduceMotion이면 정지). */
export function Skeleton({ width = '100%', height = 16, round, style }: SkeletonProps) {
  const { c, t } = useTheme();
  const reduce = useReducedMotion();
  const o = useSharedValue(1);
  useEffect(() => {
    if (reduce) {
      o.value = 1;
      return;
    }
    o.value = withRepeat(withSequence(withTiming(0.5, { duration: 700 }), withTiming(1, { duration: 700 })), -1);
  }, [reduce, o]);
  const anim = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <Animated.View
      accessibilityLabel={t('common.loading')}
      accessibilityElementsHidden
      style={[{ width, height, borderRadius: round ? radius.pill : 8, backgroundColor: c.lineStrong }, anim, style]}
    />
  );
}
