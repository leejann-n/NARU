import type { ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useTheme } from './theme';
import { layout } from './tokens';

/** 웹: 최대 폭 480 가운데 정렬, 데스크톱에서는 바깥을 line 톤 바탕으로. */
export function AppFrame({ children }: { children: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={[styles.outer, { backgroundColor: Platform.OS === 'web' ? c.line : c.paper }]}>
      <View style={[styles.inner, { backgroundColor: c.paper }]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { flex: 1, alignItems: 'center' },
  inner: { flex: 1, width: '100%', maxWidth: layout.maxWidth },
});
