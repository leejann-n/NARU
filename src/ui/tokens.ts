// 색 · 글자 · 간격 · 모서리 · 그림자 · 모션은 여기에만 둔다 (docs/DESIGN.md 2~5장).
// 순수 TS(react-native 의존 없음)라서 Unit 테스트(Q-01 대비)가 이 값을 그대로 읽는다.

export type ThemeName = 'light' | 'dark';
export type ThemeMode = ThemeName | 'system';
export type UiLocale = 'ko' | 'ja';

export interface Palette {
  paper: string;
  surface: string;
  surfaceSunken: string;
  ink: string;
  inkMuted: string;
  line: string;
  /** 버튼 · 칩 · 세그먼트 · 스켈레톤처럼 경계가 보여야 하는 곳(카드는 line). */
  lineStrong: string;
  scrim: string;
  pressed: string;
  successText: string;
  dangerText: string;
  success: string;
  danger: string;
  flame: string;
  token: string;
  /** AI 배지 스파클 (라이트 = leagueFrom, 다크는 밝게 파생) */
  ai: string;
  /** 주 버튼 알약 배경 · 글자 (라이트: 검정 알약 / 다크: paper색 알약) */
  primaryBg: string;
  primaryFg: string;
}

export const light: Palette = {
  paper: '#F7F4ED',
  surface: '#FCFBF8',
  surfaceSunken: '#F1EFE8', // line 50% over surface
  ink: '#1C1C1C',
  inkMuted: '#5F5F5F',
  line: '#E6E2D8',
  lineStrong: '#D6D1C4',
  scrim: 'rgba(28,28,28,0.4)',
  pressed: 'rgba(28,28,28,0.06)',
  successText: '#1A7A4F',
  dangerText: '#B83232',
  success: '#269264',
  danger: '#D64545',
  flame: '#DE540F',
  token: '#9A7C1E',
  ai: '#494FDF',
  primaryBg: '#1C1C1C',
  primaryFg: '#F7F4ED',
};

export const dark: Palette = {
  paper: '#141414',
  surface: '#1C1C1C',
  surfaceSunken: '#242422', // line 50% over surface
  ink: '#F7F4ED',
  inkMuted: '#A8A49C',
  line: '#2C2B28',
  lineStrong: '#3E3D39',
  scrim: 'rgba(0,0,0,0.6)',
  pressed: 'rgba(247,244,237,0.06)',
  successText: '#3DBA85',
  dangerText: '#E86A6A',
  success: '#2BA471',
  danger: '#D64545',
  flame: '#F2783A',
  token: '#C9A227',
  ai: '#9498F0',
  primaryBg: '#F7F4ED',
  primaryFg: '#1C1C1C',
};

export const palettes: Record<ThemeName, Palette> = { light, dark };

/** 라이트 · 다크 공통 색. */
export const shared = {
  white: '#FFFFFF',
  leagueFrom: '#494FDF',
  leagueTo: '#C44AC0',
  /** 리그 그라데이션 위 작은 글자의 반투명 어두운 알약: #1C1C1C 24% */
  leaguePillBase: '#1C1C1C',
  leaguePillAlpha: 0.24,
  leaguePill: 'rgba(28,28,28,0.24)',
  /** 신조어 같은 다크 카드 면(라이트 · 다크 공통): 흰 글자 대비 17:1 */
  darkCard: '#1C1C1C',
  darkCardLine: '#3E3D39',
  /** 추천 카드의 신청 원형 버튼 배경 (위의 흰 아이콘 3.27:1) */
  accept: '#E8664A',
} as const;

// ── 타이포 ──────────────────────────────────────────────
export type FontWeight = 400 | 500 | 600 | 700 | 800;
export type BodyTextVariant = 'display' | 'title1' | 'title2' | 'body' | 'callout' | 'caption' | 'micro';
/** 본문 7단계 + 브랜드 전용 워드마크(로그인 · 스플래시). */
export type TextVariant = BodyTextVariant | 'wordmark';

interface TextSpec {
  size: number;
  lineHeight: number;
  weight: FontWeight;
  /** em 단위 (−2.5% = −0.025) */
  tracking: number;
}

export const textStyles: Record<BodyTextVariant, TextSpec> = {
  display: { size: 34, lineHeight: 40, weight: 800, tracking: -0.025 },
  title1: { size: 26, lineHeight: 32, weight: 700, tracking: -0.02 },
  title2: { size: 20, lineHeight: 26, weight: 700, tracking: -0.015 },
  body: { size: 16, lineHeight: 24, weight: 400, tracking: -0.005 },
  callout: { size: 15, lineHeight: 22, weight: 600, tracking: -0.005 },
  caption: { size: 13, lineHeight: 18, weight: 400, tracking: 0 },
  micro: { size: 11, lineHeight: 14, weight: 600, tracking: 0.02 },
};

/** 브랜드 전용(7단계 밖). 48~56px. */
export const brandStyles: Record<'wordmark', TextSpec> = {
  wordmark: { size: 52, lineHeight: 60, weight: 800, tracking: -0.03 },
};

export const specOf = (v: TextVariant): TextSpec => (v === 'wordmark' ? brandStyles.wordmark : textStyles[v]);

const WEIGHT_NAME: Record<FontWeight, string> = { 400: 'Regular', 500: 'Medium', 600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold' };

/** expo-font에 등록하는 이름과 같다. 일본어는 Pretendard JP. */
export function fontFamily(locale: UiLocale, weight: FontWeight): string {
  return `${locale === 'ja' ? 'PretendardJP' : 'Pretendard'}-${WEIGHT_NAME[weight]}`;
}

export const FONT_WEIGHTS: readonly FontWeight[] = [400, 500, 600, 700, 800];

// ── 간격 · 모양 ─────────────────────────────────────────
export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 14: 56 } as const;
export const layout = {
  screenX: 20,
  section: 32,
  cardPad: 16,
  cardPadLarge: 20,
  /** 웹 최대 폭 */
  maxWidth: 480,
  touch: 44,
} as const;
export const radius = { pill: 999, card: 20, sheet: 28, input: 14 } as const;
export const border = { width: 1 } as const;

/** 떠 있는 요소(시트 · 토스트)만. 0 8 24 rgba(28,28,28,0.08) */
export const shadow = {
  floating: {
    shadowColor: '#1C1C1C',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 6,
  },
} as const;

// ── 모션 · 촉감 ─────────────────────────────────────────
export const motion = {
  pressScale: 0.97,
  pressSpring: { damping: 18, stiffness: 320, mass: 0.6 },
  slideSpring: { damping: 20, stiffness: 260, mass: 0.7 },
  screenFadeMs: 220,
  fadeUpPx: 8,
  toastMs: 2400,
  flameMs: 600,
  selectFrom: 0.9,
} as const;

export const icon = { size: 22, stroke: 1.75 } as const;

export function resolveTheme(mode: ThemeMode, systemScheme: ThemeName | null | undefined): ThemeName {
  return mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;
}
