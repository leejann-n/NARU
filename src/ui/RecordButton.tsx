import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Mic, Square } from 'lucide-react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { PressableScale } from './motion';
import { Text } from './Text';
import { useTheme } from './theme';
import { motion, space } from './tokens';

export interface RecordButtonProps {
  recording?: boolean;
  /** 입력 크기 0~1: 녹음 중 맥동. */
  level?: number;
  /** 남은 시간 0~1 (링). */
  remaining?: number;
  remainingSeconds?: number;
  onPress?: () => void;
  testID?: string;
}

const SIZE = 72;
const R = 34;
const C = 2 * Math.PI * R;

/** 72px 원. 녹음 중에는 정사각 정지 아이콘 + 입력 크기에 따라 맥동 + 남은 시간 링. */
export function RecordButton({ recording, level = 0, remaining = 1, remainingSeconds, onPress, testID }: RecordButtonProps) {
  const { c, t } = useTheme();
  const reduce = useReducedMotion();
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = recording && !reduce ? withSpring(1 + Math.min(1, Math.max(0, level)) * 0.18, motion.slideSpring) : withSpring(1, motion.slideSpring);
  }, [recording, level, reduce, pulse]);
  const halo = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  const label = recording ? t('record.stop') : t('record.start');
  return (
    <View style={styles.wrap}>
      <View style={styles.stage}>
        {recording ? <Animated.View style={[styles.halo, { backgroundColor: c.surfaceSunken, borderColor: c.line }, halo]} /> : null}
        {recording ? (
          <Svg width={SIZE} height={SIZE} style={styles.ring} viewBox={`0 0 ${SIZE} ${SIZE}`}>
            <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} stroke={c.danger} strokeWidth={3} strokeLinecap="round" fill="none" strokeDasharray={`${C * Math.max(0, Math.min(1, remaining))} ${C}`} transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`} />
          </Svg>
        ) : null}
        <PressableScale testID={testID} accessibilityRole="button" accessibilityLabel={label} haptic="medium" onPress={onPress} style={[styles.btn, { backgroundColor: c.primaryBg }]}>
          {recording ? <Square size={22} strokeWidth={2} fill={c.primaryFg} color={c.primaryFg} /> : <Mic size={28} strokeWidth={1.75} color={c.primaryFg} />}
        </PressableScale>
      </View>
      {recording && remainingSeconds != null ? (
        <Text variant="caption" color="inkMuted">
          {t('record.remaining', { n: remainingSeconds })}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: space[2] },
  stage: { width: 104, height: 104, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', width: 96, height: 96, borderRadius: 48, borderWidth: 1 },
  ring: { position: 'absolute' },
  btn: { width: SIZE, height: SIZE, borderRadius: SIZE / 2, alignItems: 'center', justifyContent: 'center' },
});
