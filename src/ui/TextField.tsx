import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { Text } from './Text';
import { useTheme } from './theme';
import { radius, space, textStyles } from './tokens';

export interface TextFieldProps extends Pick<TextInputProps, 'value' | 'onChangeText' | 'placeholder' | 'secureTextEntry' | 'keyboardType' | 'autoCapitalize' | 'autoComplete' | 'maxLength' | 'onBlur' | 'onSubmitEditing' | 'returnKeyType' | 'textContentType' | 'multiline'> {
  label: string;
  /** 입력 아래 보조 설명 */
  hint?: string;
  /** 오류 문구 (있으면 hint 대신 danger 색으로) */
  error?: string;
  /** 성공 문구 (successText) */
  success?: string;
  testID?: string;
}

/** 라벨 + 입력 + 도움말/오류. 높이 52, 모서리 input. */
export function TextField({ label, hint, error, success, testID, ...input }: TextFieldProps) {
  const { c, font } = useTheme();
  const note = error ?? success ?? hint;
  const noteColor = error ? 'dangerText' : success ? 'successText' : 'inkMuted';
  return (
    <View style={styles.wrap}>
      <Text variant="caption" weight={700}>
        {label}
      </Text>
      <TextInput
        testID={testID}
        accessibilityLabel={label}
        placeholderTextColor={c.inkMuted}
        {...input}
        style={[
          styles.input,
          input.multiline && styles.multi,
          { color: c.ink, backgroundColor: c.surface, borderColor: error ? c.dangerText : c.lineStrong, fontFamily: font(500), fontSize: textStyles.body.size },
        ]}
      />
      {note ? (
        <Text variant="caption" color={noteColor} accessibilityLiveRegion="polite">
          {note}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space[2] },
  multi: { minHeight: 96, paddingVertical: space[3], textAlignVertical: 'top' },
  input: { minHeight: 52, borderRadius: radius.input, borderWidth: 1, paddingHorizontal: space[4] },
});
