import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from './Text';
import { useTheme } from './theme';
import { layout, radius, shadow, space } from './tokens';

export interface SheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children?: ReactNode;
  testID?: string;
}

/** 바텀 시트 (신고 · 확인 · 공개 범위 설명). */
export function Sheet({ visible, onClose, title, children, testID }: SheetProps) {
  const { c, t } = useTheme();
  const insets = useSafeAreaInsets();
  const reduce = useReducedMotion();
  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root}>
        <Animated.View entering={FadeIn.duration(160)} exiting={FadeOut.duration(120)} style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }]}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('sheet.drag')} style={StyleSheet.absoluteFill} onPress={onClose} />
        </Animated.View>
        <Animated.View
          testID={testID}
          entering={reduce ? FadeIn : SlideInDown.springify().damping(22)}
          exiting={reduce ? FadeOut : SlideOutDown.duration(180)}
          accessibilityViewIsModal
          style={[styles.sheet, shadow.floating, { backgroundColor: c.surface, borderColor: c.line, paddingBottom: insets.bottom + space[6] }]}
        >
          <View style={[styles.grab, { backgroundColor: c.line }]} />
          {title ? (
            <Text variant="title2" accessibilityRole="header" style={styles.title}>
              {title}
            </Text>
          ) : null}
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { width: '100%', maxWidth: layout.maxWidth, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, borderWidth: 1, borderBottomWidth: 0, paddingHorizontal: layout.screenX, paddingTop: space[3], gap: space[3] },
  grab: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginBottom: space[2] },
  title: { marginBottom: space[1] },
});
