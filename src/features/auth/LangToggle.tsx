import { StyleSheet } from 'react-native';
import { Globe } from 'lucide-react-native';
import { PressableScale } from '@/ui/motion';
import { Text } from '@/ui/Text';
import { useTheme } from '@/ui/theme';
import { icon, space } from '@/ui/tokens';

/** 가입 화면 우상단 언어 토글 (A-04). 누르면 반대 언어로 바뀌고 기기에 저장된다. */
export function LangToggle() {
  const { c, t, locale, setLocale } = useTheme();
  const next = locale === 'ko' ? 'ja' : 'ko';
  return (
    <PressableScale testID="lang-toggle" accessibilityRole="button" accessibilityLabel={t('auth.langToggle')} haptic="selection" onPress={() => setLocale(next)} style={styles.btn}>
      <Globe size={18} strokeWidth={icon.stroke} color={c.ink} />
      <Text variant="caption" weight={700} lang={next}>
        {next === 'ja' ? '日本語' : '한국어'}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  btn: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: space[1], paddingHorizontal: space[2] },
});
