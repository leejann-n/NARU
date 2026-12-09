import { useEffect, type ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { haptics, type HapticKind } from '@/lib/haptics';
import { motion } from './tokens';

const APressable = Animated.createAnimatedComponent(Pressable);

export interface PressableScaleProps extends Omit<PressableProps, 'style' | 'children'> {
  style?: StyleProp<ViewStyle>;
  haptic?: HapticKind | false;
  children?: ReactNode;
}

/** 눌리는 것은 반응한다: scale 0.97 spring + 햅틱. reduceMotion이면 스케일 없이 햅틱만. */
export function PressableScale({ style, haptic = 'light', onPress, onPressIn, onPressOut, disabled, children, ...rest }: PressableScaleProps) {
  const reduce = useReducedMotion();
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <APressable
      {...rest}
      disabled={disabled}
      onPressIn={(e) => {
        if (!reduce) scale.set(withSpring(motion.pressScale, motion.pressSpring));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        if (!reduce) scale.set(withSpring(1, motion.pressSpring));
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (haptic) haptics[haptic]();
        onPress?.(e);
      }}
      style={[style, anim]}
    >
      {children}
    </APressable>
  );
}

/** 화면 안 내용이 8px 아래에서 220ms 동안 떠오른다. reduceMotion이면 fade만. */
export function FadeUp({ children, delay = 0, style }: { children: ReactNode; delay?: number; style?: StyleProp<ViewStyle> }) {
  const reduce = useReducedMotion();
  const entering = reduce ? undefined : FadeInDown.duration(motion.screenFadeMs).delay(delay).withInitialValues({ transform: [{ translateY: motion.fadeUpPx }], opacity: 0 });
  return (
    <Animated.View entering={entering} style={style}>
      {children}
    </Animated.View>
  );
}

export function useMounted(fn: () => void | (() => void)) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(fn, []);
}
