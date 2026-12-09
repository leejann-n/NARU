import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FadeUp } from './motion';
import { Text } from './Text';
import { useTheme } from './theme';
import { layout, space } from './tokens';

export interface ScreenProps {
  /** 큰 제목 (title1) */
  title?: string;
  /** 제목 줄 오른쪽 */
  headerRight?: ReactNode;
  scroll?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** 탭 바가 있는 화면은 아래 여백을 더 둔다. */
  tabs?: boolean;
  children?: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

/** 안전 영역 · 스크롤 · 당겨서 새로고침 · 큰 제목. 좌우 여백 20, 섹션 간격 32. 내용은 fade-up 8px. */
export function Screen({ title, headerRight, scroll = true, refreshing, onRefresh, tabs, children, contentStyle, testID }: ScreenProps) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const header = title || headerRight ? (
    <View style={styles.header}>
      <Text variant="title1" accessibilityRole="header" style={styles.title}>
        {title ?? ''}
      </Text>
      {headerRight}
    </View>
  ) : null;
  const pad = { paddingTop: insets.top + space[3], paddingBottom: (tabs ? space[6] : insets.bottom) + space[8] };
  const body = (
    <FadeUp style={[styles.body, contentStyle]}>
      {header}
      {children}
    </FadeUp>
  );
  if (!scroll) {
    return (
      <View testID={testID} style={[styles.root, { backgroundColor: c.paper }, pad]}>
        {body}
      </View>
    );
  }
  return (
    <ScrollView
      testID={testID}
      style={[styles.root, { backgroundColor: c.paper }]}
      contentContainerStyle={pad}
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={c.inkMuted} /> : undefined}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {body}
    </ScrollView>
  );
}

/** 섹션: 간격 32. */
export function Section({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      {title ? (
        <Text variant="title2" accessibilityRole="header">
          {title}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { paddingHorizontal: layout.screenX, gap: layout.section },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  title: { flex: 1 },
  section: { gap: space[3] },
});
