// AI가 만든 텍스트는 문자열이 아니라 "AiText"로만 다룬다. (ADR-011, CLAUDE.md "AI 표시")
// AiText는 불투명 객체라 <Text>{aiText}</Text>로 직접 그릴 수 없다(타입 · 런타임 모두 오류).
// 그릴 수 있는 곳은 <AiContent>뿐이고, 거기서 배지가 자동으로 붙는다.
import type { TKey } from '@/i18n';

export type AiKind = 'character' | 'example' | 'correction' | 'translation' | 'draft';

export const AI_KINDS: readonly AiKind[] = ['character', 'example', 'correction', 'translation', 'draft'];

declare const aiBrand: unique symbol;

export interface AiText {
  readonly [aiBrand]: true;
  readonly kind: AiKind;
  /** AiContent 안에서만 읽는다. */
  readonly __text: string;
}

export function asAi(text: string, kind: AiKind): AiText {
  return Object.freeze({ kind, __text: text }) as unknown as AiText;
}

export function isAiText(value: unknown): value is AiText {
  return typeof value === 'object' && value !== null && '__text' in value && 'kind' in value;
}

/** 서버 행(`ai_generated` 플래그)을 화면용 값으로 바꾼다: AI면 AiText, 아니면 평문. */
export function fromServerText(row: { text: string; ai_generated: boolean; ai_kind?: AiKind | null }): AiText | string {
  return row.ai_generated ? asAi(row.text, row.ai_kind ?? 'character') : row.text;
}

export const aiLabelKey = (kind: AiKind): TKey => `ai.${kind}` as TKey;

export function aiTextOf(value: AiText): string {
  return value.__text;
}
