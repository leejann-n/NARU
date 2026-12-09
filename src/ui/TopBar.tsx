import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { IconButton } from './IconButton';
import { useTheme } from './theme';

/** 화면 맨 위 줄: 왼쪽 뒤로 가기(선택) · 오른쪽 슬롯(언어 토글 등). */
export function TopBar({ onBack, right }: { onBack?: () => void; right?: ReactNode }) {
  const { t } = useTheme();
  return (
    <View style={styles.bar}>
      {onBack ? <IconButton icon={ChevronLeft} label={t('common.back')} onPress={onBack} testID="topbar-back" /> : <View />}
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
});
