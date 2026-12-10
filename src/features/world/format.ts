import type { TKey, TParams } from '@/i18n';
import { kstDate } from '@/lib/time';

type T = (key: TKey, params?: TParams) => string;

/** 'YYYY-MM-DD' → 달 · 일 */
export function monthDay(date: string): { m: number; d: number } {
  const [, m, d] = date.split('-').map(Number);
  return { m: m!, d: d! };
}

/** 1970-01-01부터 센 KST 날짜 번호 — 오늘의 문장 · 미션 순환용. */
export function dayNumber(date: string = kstDate()): number {
  return Math.floor(Date.parse(date) / 86_400_000);
}

export function relativeTime(iso: string, t: T, now: number = Date.now()): string {
  const min = Math.max(0, Math.floor((now - Date.parse(iso)) / 60_000));
  if (min < 1) return t('time.justNow');
  if (min < 60) return t('time.minutesAgo', { n: min });
  const h = Math.floor(min / 60);
  if (h < 24) return t('time.hoursAgo', { n: h });
  return t('time.daysAgo', { n: Math.floor(h / 24) });
}
