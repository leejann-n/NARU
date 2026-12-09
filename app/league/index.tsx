import { View } from 'react-native';
import { EmptyState } from '@/ui/EmptyState';
import { GradientHeader } from '@/ui/GradientHeader';
import { useTheme } from '@/ui/theme';

// 리그는 유일한 그라데이션 화면 (G-01~08은 P10).
export default function League() {
  const { c, t } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: c.paper }}>
      <GradientHeader title={t('screen.league.title')} />
      <EmptyState title={t('screen.league.title')} body={t('placeholder.body')} />
    </View>
  );
}
