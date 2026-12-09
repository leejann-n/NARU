import { useEffect, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { haptics } from '@/lib/haptics';
import { PressableScale } from './motion';
import { Text } from './Text';
import { useTheme } from './theme';
import { motion, radius, shared } from './tokens';

export interface SegmentOption<V extends string> {
  value: V;
  label: string;
}

export interface SegmentedTabsProps<V extends string> {
  options: readonly SegmentOption<V>[];
  value: V;
  onChange: (v: V) => void;
  /** 그라데이션(리그) 위에 올릴 때는 흰 바탕 인디케이터를 쓴다. */
  onGradient?: boolean;
  testID?: string;
}

const PAD = 3;

/** 알약 세그먼트: 선택 쪽 인디케이터가 미끄러진다. reduceMotion이면 바로 이동. */
export function SegmentedTabs<V extends string>({ options, value, onChange, onGradient, testID }: SegmentedTabsProps<V>) {
  const { c } = useTheme();
  const reduce = useReducedMotion();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const segW = width > 0 ? (width - PAD * 2) / options.length : 0;
  const x = useSharedValue(index * segW);

  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    setWidth(w);
    const sw = (w - PAD * 2) / options.length;
    x.set(index * sw);
  };

  // 선택이 바뀌면 인디케이터를 옮긴다.
  useEffect(() => {
    if (segW <= 0) return;
    const target = index * segW;
    x.set(reduce ? target : withSpring(target, motion.slideSpring));
  }, [index, segW, reduce, x]);

  return (
    <View testID={testID} accessibilityRole="tablist" onLayout={onLayout} style={[styles.bar, { backgroundColor: onGradient ? shared.leaguePill : c.surfaceSunken }]}>
      {segW > 0 ? <Animated.View style={[styles.indicator, { width: segW, backgroundColor: onGradient ? shared.white : c.surface, borderColor: onGradient ? 'transparent' : c.lineStrong }, style]} /> : null}
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <PressableScale
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            aria-selected={selected}
            accessibilityLabel={o.label}
            haptic={false}
            onPress={() => {
              if (!selected) {
                haptics.selection();
                onChange(o.value);
              }
            }}
            style={styles.seg}
          >
            <Text variant="callout" color={onGradient ? (selected ? 'fixedInk' : 'white') : selected ? 'ink' : 'inkMuted'} align="center">
              {o.label}
            </Text>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', padding: PAD, borderRadius: radius.pill, minHeight: 44 },
  indicator: { position: 'absolute', top: PAD, bottom: PAD, left: PAD, borderRadius: radius.pill, borderWidth: 1 },
  seg: { flex: 1, minHeight: 38, alignItems: 'center', justifyContent: 'center' },
});
