import { CONTRAST_LARGE_TEXT_MIN, CONTRAST_NON_TEXT_MIN, CONTRAST_TEXT_MIN } from './constants';

type RGB = [number, number, number];

function parseHex(hex: string): RGB {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) throw new Error(`invalid hex color: ${hex}`);
  const n = parseInt(m[1]!, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex([r, g, b]: RGB): string {
  return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as RGB;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(fg: string, bg: string): number {
  const [a, b] = [relativeLuminance(fg), relativeLuminance(bg)];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** fg를 alpha 불투명도로 bg 위에 얹은 색. */
export function blend(fg: string, bg: string, alpha: number): string {
  const [f, b] = [parseHex(fg), parseHex(bg)];
  return toHex(f.map((v, i) => v * alpha + b[i]! * (1 - alpha)) as RGB);
}

export const meetsText = (fg: string, bg: string) => contrastRatio(fg, bg) >= CONTRAST_TEXT_MIN;
export const meetsLargeText = (fg: string, bg: string) => contrastRatio(fg, bg) >= CONTRAST_LARGE_TEXT_MIN;
export const meetsNonText = (fg: string, bg: string) => contrastRatio(fg, bg) >= CONTRAST_NON_TEXT_MIN;

const PILL_ALPHA = 0.24; // DESIGN.md leaguePill: #1C1C1C 24%

/**
 * 리그 그라데이션 양 끝 색 검사: 큰 글자(굵은 점수)는 끝 색 위에서 3:1,
 * 작은 글자는 leaguePill(어두운 24%) 위에서 4.5:1.
 */
export function leagueGradientCheck(from: string, to: string, textColor: string, pillColor: string) {
  const ends = [from, to];
  const large = ends.map((bg) => contrastRatio(textColor, bg));
  const small = ends.map((bg) => contrastRatio(textColor, blend(pillColor, bg, PILL_ALPHA)));
  return {
    largeTextOk: large.every((r) => r >= CONTRAST_LARGE_TEXT_MIN),
    smallTextOnPillOk: small.every((r) => r >= CONTRAST_TEXT_MIN),
    largeRatios: large,
    smallRatios: small,
  };
}
