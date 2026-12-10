import { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { haptics } from '@/lib/haptics';
import { Text } from './Text';
import { useTheme } from './theme';
import { radius, space } from './tokens';

const ITEM_H = 44;
const VISIBLE = 5;

export interface WheelItem {
  value: number;
  label: string;
}

interface ColumnProps {
  items: readonly WheelItem[];
  selected: number | null;
  /** 아직 고르지 않았을 때 처음 보여 줄 값 */
  startAt: number;
  onSelect: (v: number) => void;
  label: string;
  testID: string;
}

function Column({ items, selected, startAt, onSelect, label, testID }: ColumnProps) {
  const { c } = useTheme();
  const ref = useRef<ScrollViewInstance>(null);
  const pressedAt = useRef(0);
  const indexOf = (v: number) => Math.max(0, items.findIndex((i) => i.value === v));
  const initial = indexOf(selected ?? startAt);

  // 목록이 바뀌면(월에 따라 일수 변경) 선택된 위치로 다시 맞춘다.
  useEffect(() => {
    const t = setTimeout(() => ref.current?.scrollTo({ y: initial * ITEM_H, animated: false }), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);

  const settle = (y: number) => {
    if (Date.now() - pressedAt.current < 800) return;   // 항목을 눌러 스크롤한 직후의 멈춤 신호는 무시한다
    const i = Math.min(items.length - 1, Math.max(0, Math.round(y / ITEM_H)));
    const v = items[i]!.value;
    if (v !== selected) {
      haptics.selection();
      onSelect(v);
    }
  };

  return (
    <View style={styles.col}>
      {/* 가운데 선택 띠: 배경 면 + 위아래 선 (스크롤 뒤에 깔린다) */}
      <View pointerEvents="none" style={[styles.band, { borderColor: c.lineStrong, backgroundColor: c.surfaceSunken }]} />
      <ScrollView
        ref={ref}
        testID={testID}
        accessibilityLabel={label}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_H}
        decelerationRate="fast"
        scrollEventThrottle={16}
        onMomentumScrollEnd={(e) => settle(e.nativeEvent.contentOffset.y)}
        onScrollEndDrag={(e) => settle(e.nativeEvent.contentOffset.y)}
        contentContainerStyle={{ paddingVertical: ITEM_H * Math.floor(VISIBLE / 2) }}
        style={{ height: ITEM_H * VISIBLE }}
        nestedScrollEnabled
      >
        {items.map((it) => {
          const on = it.value === selected;
          return (
            <Pressable
              key={it.value}
              accessibilityRole="button"
              accessibilityLabel={it.label}
              accessibilityState={{ selected: on }}
              onPress={() => {
                pressedAt.current = Date.now();
                ref.current?.scrollTo({ y: indexOf(it.value) * ITEM_H, animated: true });
                haptics.selection();
                onSelect(it.value);
              }}
              style={[styles.item, on && { backgroundColor: c.surfaceSunken, borderRadius: radius.input }]}
            >
              <Text variant="callout" color={on ? 'ink' : 'inkMuted'} weight={on ? 800 : 400}>
                {it.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

export interface DateWheelProps {
  year: number | null;
  month: number | null;
  day: number | null;
  onChange: (next: { year: number | null; month: number | null; day: number | null }) => void;
  /** 올해 · 가장 이른 해 */
  maxYear: number;
  minYear: number;
  labels: { year: (n: number) => string; month: (n: number) => string; day: (n: number) => string };
  testID?: string;
}

const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** 생년월일 휠: 연 · 월 · 일 세 칸. 스크롤해서 멈추거나 항목을 눌러서 고른다. 고르기 전에는 아무 값도 선택돼 있지 않다. */
export function DateWheel({ year, month, day, onChange, maxYear, minYear, labels, testID }: DateWheelProps) {
  const years: WheelItem[] = [];
  for (let y = maxYear; y >= minYear; y--) years.push({ value: y, label: labels.year(y) });
  const months: WheelItem[] = Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: labels.month(i + 1) }));
  const dayCount = daysIn(year ?? 2000, month ?? 1);
  const days: WheelItem[] = Array.from({ length: dayCount }, (_, i) => ({ value: i + 1, label: labels.day(i + 1) }));

  const set = (patch: Partial<{ year: number; month: number; day: number }>) => {
    const y = patch.year ?? year;
    const m = patch.month ?? month;
    let d = patch.day ?? day;
    if (d !== null && y !== null && m !== null && d > daysIn(y, m)) d = daysIn(y, m);   // 2월 30일 같은 날짜는 만들지 않는다
    onChange({ year: y, month: m, day: d });
  };

  return (
    <View testID={testID} style={styles.row}>
      <Column testID={`${testID}-year`} label={labels.year(0).replace('0', '')} items={years} selected={year} startAt={2000} onSelect={(v) => set({ year: v })} />
      <Column testID={`${testID}-month`} label={labels.month(0).replace('0', '')} items={months} selected={month} startAt={1} onSelect={(v) => set({ month: v })} />
      <Column testID={`${testID}-day`} label={labels.day(0).replace('0', '')} items={days} selected={day} startAt={1} onSelect={(v) => set({ day: v })} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space[2] },
  col: { flex: 1, height: ITEM_H * VISIBLE, overflow: 'hidden' },
  item: { height: ITEM_H, alignItems: 'center', justifyContent: 'center' },
  band: { position: 'absolute', left: 0, right: 0, top: ITEM_H * Math.floor(VISIBLE / 2), height: ITEM_H, borderTopWidth: 1, borderBottomWidth: 1, borderRadius: radius.input },
});
