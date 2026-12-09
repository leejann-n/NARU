// 타입 안전한 번역. 키는 ko.json 기준이고, ja.json과 키 · {자리표시} 집합이 같아야 한다(Unit 테스트).
import ko from './ko.json';
import ja from './ja.json';
import type { UiLocale } from '@/ui/tokens';

export type TKey = keyof typeof ko;
export type TParams = Record<string, string | number>;

const dictionaries: Record<UiLocale, Record<TKey, string>> = { ko, ja };

export const LOCALES: readonly UiLocale[] = ['ko', 'ja'];

export function translate(locale: UiLocale, key: TKey, params?: TParams): string {
  const raw = dictionaries[locale][key] ?? dictionaries.ko[key] ?? key;
  if (!params) return raw;
  return raw.replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name]) : m));
}

/** 기기 언어(예: 'ja-JP')에서 앱 언어를 고른다. 일본어가 아니면 한국어. */
export function pickLocale(deviceLanguageCode: string | null | undefined): UiLocale {
  return deviceLanguageCode?.toLowerCase().startsWith('ja') ? 'ja' : 'ko';
}

export const dictionariesForTest = dictionaries;
