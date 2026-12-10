import { useState, type ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';
import { Badge } from './Badge';
import { IconButton } from './IconButton';
import { useIsDemo, useIsRestricted } from './demo';
import { FadeUp } from './motion';
import { Text } from './Text';
import { TOAST_SPACE, useToast, useToastInset } from './Toast';
import { useTheme } from './theme';
import { layout, radius, space } from './tokens';

/** 탭 바 높이(app/(tabs)/_layout.tsx와 같다). */
export const TAB_BAR_HEIGHT = 60;
/** 하단 CTA 바 높이를 측정하기 전 추정값(버튼 52 + 위 12 + 아래 12). */
const FOOTER_GUESS = 76;

export interface ScreenProps {
  /** 하단 고정 CTA(안전 영역 포함). 스크롤 밖에 붙어 있어 주 버튼이 밀려나지 않는다. */
  footer?: ReactNode;
  /** 주면 제목 줄 왼쪽에 뒤로가기를 넣는다(한 줄 헤더). */
  onBack?: () => void;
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
export function Screen({ footer, onBack, title, headerRight, scroll = true, refreshing, onRefresh, tabs, children, contentStyle, testID }: ScreenProps) {
  const { c, t } = useTheme();
  const demo = useIsDemo();
  const restricted = useIsRestricted();
  const insets = useSafeAreaInsets();
  const [footerH, setFooterH] = useState(FOOTER_GUESS + insets.bottom);
  const { visible: toastOn } = useToast();
  useToastInset(footer ? footerH : tabs ? TAB_BAR_HEIGHT + insets.bottom : insets.bottom);
  const header = title || headerRight || onBack ? (
    <View style={styles.header}>
      {onBack ? <IconButton icon={ChevronLeft} label={t('common.back')} onPress={onBack} testID="topbar-back" style={styles.back} /> : null}
      <Text variant="title1" accessibilityRole="header" style={styles.title}>
        {title ?? ''}
      </Text>
      {headerRight}
    </View>
  ) : null;
  const pad = { paddingTop: insets.top + space[3], paddingBottom: (footer ? space[6] : (tabs ? space[10] : insets.bottom) + space[8]) + (toastOn ? TOAST_SPACE : 0) };
  const bar = footer ? (
    <View onLayout={(e) => setFooterH(Math.round(e.nativeEvent.layout.height))} style={[styles.footer, { backgroundColor: c.paper, borderTopColor: c.line, paddingBottom: insets.bottom + space[3] }]}>{footer}</View>
  ) : null;
  const body = (
    <FadeUp style={[styles.body, contentStyle]}>
      {demo ? (
        <View style={styles.demo}>
          <Badge kind="demo" label={t('badge.demo')} />
        </View>
      ) : null}
      {restricted ? (
        <View testID="restricted-banner" accessibilityRole="alert" style={[styles.banner, { backgroundColor: c.surfaceSunken, borderColor: c.line }]}>
          <Text variant="caption">{t('restricted.banner')}</Text>
        </View>
      ) : null}
      {header}
      {children}
    </FadeUp>
  );
  if (!scroll) {
    return (
      <View style={styles.root}>
        <View testID={testID} style={[styles.root, { backgroundColor: c.paper }, pad]}>
          {body}
        </View>
        {bar}
      </View>
    );
  }
  return (
    <View style={[styles.root, { backgroundColor: c.paper }]}>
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
    {bar}
    </View>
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
  footer: { paddingHorizontal: layout.screenX, paddingTop: space[3], borderTopWidth: 1, gap: space[2] },
  body: { paddingHorizontal: layout.screenX, gap: layout.section },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  title: { flex: 1 },
  back: { marginLeft: -space[3] },
  section: { gap: space[3] },
  banner: { padding: space[3], borderRadius: radius.input, borderWidth: 1, marginBottom: space[2] - layout.section },
  // 본문 gap(32)을 줄여 배지를 제목 가까이에 붙인다.
  demo: { marginBottom: space[2] - layout.section },
});
