import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';
import { useTheme } from './theme';
import { light, shared, textStyles, type FontWeight, type Palette, type TextVariant, type UiLocale } from './tokens';

export type TextColor = 'ink' | 'inkMuted' | 'successText' | 'dangerText' | 'primaryFg' | 'white' | 'fixedInk';

export interface TextProps extends Omit<RNTextProps, 'children'> {
  variant?: TextVariant;
  color?: TextColor;
  align?: TextStyle['textAlign'];
  /** 선택 상태 강조 등에서만 굵기를 바꾼다. */
  weight?: FontWeight;
  /** 이 글이 쓰인 언어. 한국어 앱에서 일본어 문장을 그릴 때 'ja'(Pretendard JP). */
  lang?: UiLocale;
  children?: string | number | (string | number | false | null | undefined)[];
}

/** 글자는 3장의 7단계 스타일만. 숫자는 항상 tabular-nums. 시스템 글자 크기 130%까지. */
export function Text({ variant = 'body', color = 'ink', align, weight, lang, style, children, ...rest }: TextProps) {
  const { c, font } = useTheme();
  const s = textStyles[variant];
  const fill = color === 'white' ? shared.white : color === 'fixedInk' ? light.ink : c[color as keyof Palette];
  return (
    <RNText
      maxFontSizeMultiplier={1.3}
      {...rest}
      {...(lang ? ({ lang } as object) : null)}
      style={[
        {
          color: fill,
          fontFamily: font(weight ?? s.weight, lang),
          fontSize: s.size,
          lineHeight: s.lineHeight,
          letterSpacing: s.tracking * s.size,
          fontVariant: ['tabular-nums'],
          textAlign: align,
        },
        style,
      ]}
    >
      {children}
    </RNText>
  );
}
