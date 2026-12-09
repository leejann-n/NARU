import type { TKey } from '@/i18n';

/** 관심사 · 알려 줄 수 있는 것: 서버에는 id만 저장하고 라벨은 i18n. */
export const INTEREST_IDS = ['travel', 'food', 'music', 'drama', 'movie', 'game', 'sports', 'fashion', 'tech', 'books', 'art', 'anime'] as const;
export const TEACH_IDS = ['daily', 'slang', 'pronunciation', 'culture'] as const;

export const interestKey = (id: string) => `interests.${id}` as TKey;
export const teachKey = (id: string) => `teach.${id}` as TKey;
