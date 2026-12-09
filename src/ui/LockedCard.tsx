import { StyleSheet, View } from 'react-native';
import { Lock } from 'lucide-react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { haptics } from '@/lib/haptics';
import { Button } from './Button';
import { PressableScale } from './motion';
import { Text } from './Text';
import { useTheme } from './theme';
import { icon, layout, radius, space } from './tokens';

export interface LockedCardProps {
  title: string;
  body?: string;
  ctaLabel?: string;
  onCta?: () => void;
}

const COLS = 12;
const ROWS = 4;
// 겉보기 모자이크(내용 없음): 결정적 명암.
const cells = Array.from({ length: COLS * ROWS }, (_, i) => 0.25 + ((i * 37 + (i % 5) * 11) % 50) / 100);

/** 모자이크 + 자물쇠 + CTA. 탭하면 살짝 흔들리고 warning 햅틱. 모자이크는 실제 내용을 담지 않는다. */
export function LockedCard({ title, body, ctaLabel, onCta }: LockedCardProps) {
  const { c } = useTheme();
  const reduce = useReducedMotion();
  const x = useSharedValue(0);
  const anim = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const shake = () => {
    haptics.warning();
    if (reduce) return;
    x.set(withSequence(withTiming(-6, { duration: 50 }), withTiming(6, { duration: 80 }), withTiming(-4, { duration: 70 }), withTiming(0, { duration: 50 })));
  };
  return (
    <Animated.View style={[styles.card, { backgroundColor: c.surface, borderColor: c.line }, anim]}>
      <PressableScale accessibilityRole="button" accessibilityLabel={title} haptic={false} onPress={shake} style={styles.mosaicWrap}>
        <View style={styles.mosaic} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {cells.map((o, i) => (
            <View key={i} style={[styles.cell, { backgroundColor: c.inkMuted, opacity: o * 0.5 }]} />
          ))}
        </View>
        <View style={[styles.lock, { backgroundColor: c.surface, borderColor: c.line }]}>
          <Lock size={icon.size} strokeWidth={icon.stroke} color={c.ink} />
        </View>
      </PressableScale>
      <Text variant="title2" align="center">
        {title}
      </Text>
      {body ? (
        <Text variant="caption" color="inkMuted" align="center">
          {body}
        </Text>
      ) : null}
      {ctaLabel && onCta ? <Button variant="secondary" label={ctaLabel} onPress={onCta} style={styles.cta} /> : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.card, borderWidth: 1, padding: layout.cardPadLarge, alignItems: 'center', gap: space[2] },
  mosaicWrap: { width: '100%', height: 96, borderRadius: radius.input, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', marginBottom: space[2] },
  mosaic: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / COLS}%`, height: `${100 / ROWS}%` },
  lock: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  cta: { marginTop: space[2], alignSelf: 'center' },
});
