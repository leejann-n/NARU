// 리그 전용. 다른 폴더에서 import하면 lint 에러 (eslint.config.js).
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import type { LucideIcon } from 'lucide-react-native';
import { PressableScale } from './motion';
import { Text } from './Text';
import { radius, shared, space } from './tokens';

export interface GradientHeaderProps {
  /** 가운데 제목 */
  title: string;
  /** 왼쪽 슬롯(뒤로 가기 등) */
  leading?: ReactNode;
  /** 오른쪽 작은 글자(남은 일수 등) */
  trailing?: string;
  children?: ReactNode;
}

/** 그라데이션은 리그에만. 작은 글자는 leaguePill 위에, 큰 점수는 800 굵기 흰색으로. */
export function GradientHeader({ title, leading, trailing, children }: GradientHeaderProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.root}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="league" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={shared.leagueFrom} />
            <Stop offset="1" stopColor={shared.leagueTo} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#league)" />
      </Svg>
      <View style={[styles.content, { paddingTop: insets.top + space[2] }]}>
        <View style={styles.bar}>
          <View style={styles.side}>{leading}</View>
          <Text variant="callout" color="white" accessibilityRole="header">
            {title}
          </Text>
          <View style={[styles.side, styles.right]}>{trailing ? <GradientPill text={trailing} /> : null}</View>
        </View>
        {children}
      </View>
    </View>
  );
}

/** 큰 점수: display(800) 흰색. 그라데이션 양 끝에서 3:1 이상(Q-01). */
export function GradientScore({ text }: { text: string }) {
  return (
    <Text variant="display" color="white" align="center" style={styles.score}>
      {text}
    </Text>
  );
}

/** 녹음 · 학습 · 평가 같은 원형 단축 버튼: leaguePill 원 + 흰 아이콘 + 라벨. */
export function GradientShortcut({ icon: Icon, label, onPress }: { icon: LucideIcon; label: string; onPress?: () => void }) {
  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.shortcut}>
      <View style={styles.shortcutCircle}>
        <Icon size={22} strokeWidth={1.75} color={shared.white} />
      </View>
      <View style={styles.shortcutPill}><Text variant="micro" color="white">{label}</Text></View>
    </PressableScale>
  );
}

/** 작은 글자는 leaguePill 알약 위에. */
export function GradientPill({ text }: { text: string }) {
  return (
    <View style={styles.pill}>
      <Text variant="caption" color="white">
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  shortcutPill: { backgroundColor: shared.leaguePill, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  root: { overflow: 'hidden', borderBottomLeftRadius: radius.card, borderBottomRightRadius: radius.card },
  content: { paddingHorizontal: space[5], paddingBottom: space[6], gap: space[3] },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  side: { width: 88, alignItems: 'flex-start' },
  right: { alignItems: 'flex-end' },
  score: { marginTop: space[2] },
  shortcut: { alignItems: 'center', gap: space[1], minWidth: 56, minHeight: 44 },
  shortcutCircle: { width: 48, height: 48, borderRadius: 24, backgroundColor: shared.leaguePill, alignItems: 'center', justifyContent: 'center' },
  pill: { alignSelf: 'center', paddingHorizontal: space[3], paddingVertical: space[1], borderRadius: radius.pill, backgroundColor: shared.leaguePill },
});
