import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import Animated, { FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { PressableScale } from './motion';
import { Text } from './Text';
import { useTheme } from './theme';
import { icon, space } from './tokens';

export interface AccordionProps {
  title: string;
  defaultOpen?: boolean;
  children: ReactNode;
  testID?: string;
}

/** 마이 화면 섹션. */
export function Accordion({ title, defaultOpen, children, testID }: AccordionProps) {
  const { c, t } = useTheme();
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(!!defaultOpen);
  const turn = useSharedValue(defaultOpen ? 1 : 0);
  const chevron = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 180}deg` }] }));
  return (
    <View style={[styles.wrap, { borderBottomColor: c.line }]}>
      <PressableScale
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${open ? t('a11y.collapse') : t('a11y.expand')}`}
        accessibilityState={{ expanded: open }}
        onPress={() => {
          const next = !open;
          setOpen(next);
          turn.value = reduce ? (next ? 1 : 0) : withTiming(next ? 1 : 0, { duration: 180 });
        }}
        style={styles.head}
      >
        <Text variant="callout" style={styles.title}>
          {title}
        </Text>
        <Animated.View style={chevron}>
          <ChevronDown size={20} strokeWidth={icon.stroke} color={c.inkMuted} />
        </Animated.View>
      </PressableScale>
      {open ? (
        <Animated.View entering={FadeIn.duration(180)} style={styles.body}>
          {children}
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderBottomWidth: 1 },
  head: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { flex: 1 },
  body: { paddingBottom: space[4], paddingTop: space[1] },
});
