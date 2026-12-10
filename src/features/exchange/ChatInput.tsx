import { StyleSheet, TextInput, View } from 'react-native';
import { Button } from '@/ui/Button';
import { useTheme } from '@/ui/theme';
import { radius, space, textStyles } from '@/ui/tokens';

export interface ChatInputProps {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  placeholder: string;
  disabled?: boolean;
  busy?: boolean;
  testIDPrefix: string;
}

/** 텍스트만 보내는 입력(첨부 버튼 없음 — X6). */
export function ChatInput({ value, onChange, onSend, placeholder, disabled, busy, testIDPrefix }: ChatInputProps) {
  const { c, t, font } = useTheme();
  return (
    <View style={styles.row}>
      <TextInput
        testID={`${testIDPrefix}-input`}
        accessibilityLabel={placeholder}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={c.inkMuted}
        editable={!disabled}
        maxLength={1000}
        returnKeyType="send"
        onSubmitEditing={onSend}
        style={[styles.input, { color: c.ink, backgroundColor: c.surface, borderColor: c.lineStrong, fontFamily: font(500), fontSize: textStyles.body.size }]}
      />
      <Button testID={`${testIDPrefix}-send`} label={t('chat.send')} onPress={onSend} disabled={disabled || busy || !value.trim()} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  input: { flex: 1, minHeight: 48, borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: space[4] },
});
