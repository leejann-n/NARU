import { useRef, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';
import { IconButton } from '@/ui/IconButton';
import { useTheme } from '@/ui/theme';
import { useToastInset } from '@/ui/Toast';
import { layout, space } from '@/ui/tokens';

export interface ChatShellProps {
  testID: string;
  onBack: () => void;
  /** 뒤로가기 오른쪽 제목 영역 */
  title: ReactNode;
  right?: ReactNode;
  /** 제목 아래 고정 영역(AI 캐릭터 소개 등) */
  top?: ReactNode;
  children: ReactNode;
  footer: ReactNode;
}

/** 채팅 공용 틀: 한 줄 헤더 · 아래로 붙어 자라는 대화 목록 · 하단 고정 입력. 새 내용이 생기면 맨 아래로 내린다. */
export function ChatShell({ testID, onBack, title, right, top, children, footer }: ChatShellProps) {
  const { c, t } = useTheme();
  const insets = useSafeAreaInsets();
  const ref = useRef<ScrollViewInstance>(null);
  const [footerH, setFooterH] = useState(72 + insets.bottom);
  useToastInset(footerH);
  return (
    <View testID={testID} style={[styles.root, { backgroundColor: c.paper, paddingTop: insets.top + space[2] }]}>
      <View style={styles.header}>
        <IconButton icon={ChevronLeft} label={t('common.back')} onPress={onBack} testID="topbar-back" />
        <View style={styles.title}>{title}</View>
        {right}
      </View>
      {top}
      <ScrollView ref={ref} style={styles.list} contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" onContentSizeChange={() => ref.current?.scrollToEnd({ animated: true })}>
        {children}
      </ScrollView>
      <View onLayout={(e) => setFooterH(Math.round(e.nativeEvent.layout.height))} style={[styles.footer, { backgroundColor: c.paper, borderTopColor: c.line, paddingBottom: insets.bottom + space[3] }]}>{footer}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: space[1], paddingHorizontal: layout.screenX - space[3], minHeight: 48 },
  title: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space[2] },
  list: { flex: 1 },
  listContent: { paddingHorizontal: layout.screenX, paddingTop: space[5], paddingBottom: space[4], gap: space[3] },
  footer: { paddingHorizontal: layout.screenX, paddingTop: space[3], borderTopWidth: 1, gap: space[2] },
});
