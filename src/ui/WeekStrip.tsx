import { StyleSheet, View } from 'react-native';
import { Check } from 'lucide-react-native';
import type { TKey } from '@/i18n';
import { Text } from './Text';
import { useTheme } from './theme';
import { space } from './tokens';

export type DayState = 'none' | 'today' | 'done';

const DAY_KEYS: TKey[] = ['week.mon', 'week.tue', 'week.wed', 'week.thu', 'week.fri', 'week.sat', 'week.sun'];

export interface WeekStripProps {
  /** 월~일 7칸. */
  days: readonly DayState[];
  /** 오늘 요일 인덱스(0=월) — 라벨 굵게. */
  todayIndex?: number;
}

/** 월~일 7칸, 불꽃 상태 3종: 아직 · 오늘(테두리) · 완료(불꽃색 체크). 색만으로 알리지 않는다. */
export function WeekStrip({ days, todayIndex }: WeekStripProps) {
  const { c, t } = useTheme();
  return (
    <View style={styles.row}>
      {days.map((state, i) => {
        const label = `${t(DAY_KEYS[i]!)} ${t(state === 'done' ? 'week.done' : state === 'today' ? 'week.today' : 'week.none')}`;
        return (
          <View key={i} style={styles.col} accessible accessibilityLabel={label}>
            <Text variant="micro" color={i === todayIndex ? 'ink' : 'inkMuted'}>
              {t(DAY_KEYS[i]!)}
            </Text>
            <View
              style={[
                styles.dot,
                state === 'done' && { backgroundColor: c.flame, borderColor: c.flame },
                state === 'today' && { backgroundColor: c.surfaceSunken, borderColor: c.ink, borderWidth: 1.5 },
                state === 'none' && { backgroundColor: c.surfaceSunken, borderColor: c.lineStrong },
              ]}
            >
              {state === 'done' ? <Check size={16} strokeWidth={3} color={c.primaryFg} /> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  col: { alignItems: 'center', gap: space[2], flex: 1 },
  dot: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
