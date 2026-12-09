import { AI_ALLOWED_SURFACES, type AI_BADGES, type AI_SOURCES } from './constants';

export type AiSource = (typeof AI_SOURCES)[number];
export type AiBadge = (typeof AI_BADGES)[number];

const BADGE_BY_SOURCE: Record<AiSource, AiBadge> = {
  character: 'ai_character',
  example: 'ai_example',
  correction: 'ai_correction',
  translation: 'ai_translation',
  slang_draft: 'ai_draft',
};

/**
 * ai_generated + 출처 → 배지 종류. AI 텍스트인데 출처를 모르면 오류(배지를 조용히 빼먹지 않는다, AI1).
 */
export function aiBadgeFor(input: { aiGenerated: boolean; source?: AiSource }): AiBadge | null {
  if (!input.aiGenerated) return null;
  const badge = input.source ? BADGE_BY_SOURCE[input.source] : undefined;
  if (!badge) throw new Error('AI 생성 텍스트에는 알려진 출처가 필요합니다');
  return badge;
}

/** AI는 허용 목록의 화면에만 나온다. 평가 · 추천 · 리그와 모르는 화면은 거부 (AI2). */
export function isAiAllowedOn(surface: string): boolean {
  return (AI_ALLOWED_SURFACES as readonly string[]).includes(surface);
}
