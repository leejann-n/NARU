// 시간은 UTC+9(KST)만 쓴다. 한국 · 일본 동일. (docs/RULES.md TIMEZONE_OFFSET)
// 이 파일 밖에서 Date의 로컬 시간 메서드(getHours 등)를 쓰지 않는다.

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

export type DateString = string; // 'YYYY-MM-DD'

function pad(n: number, len = 2): string {
  return String(n).padStart(len, '0');
}

/** now를 KST로 옮긴 "UTC 필드로 읽는" Date. 필드는 getUTC*로만 읽는다. */
function shifted(now: Date): Date {
  return new Date(now.getTime() + KST_OFFSET_MS);
}

function format(d: Date): DateString {
  return `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** KST 기준 오늘 날짜. */
export function kstDate(now: Date = new Date()): DateString {
  return format(shifted(now));
}

/** KST 기준 이번 주 월요일 00:00의 날짜 (리그 주 시작). */
export function kstWeekStart(now: Date = new Date()): DateString {
  const s = shifted(now);
  const sinceMonday = (s.getUTCDay() + 6) % 7; // 월=0 … 일=6
  return format(new Date(s.getTime() - sinceMonday * 24 * 60 * 60 * 1000));
}

/** KST 기준 만 나이. birthDate는 'YYYY-MM-DD'. 생일 당일에 한 살 늘어난다. */
export function ageOn(birthDate: DateString, now: Date = new Date()): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate);
  if (!m) throw new Error(`invalid birthDate: ${birthDate}`);
  const [by, bm, bd] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const s = shifted(now);
  const [y, mo, d] = [s.getUTCFullYear(), s.getUTCMonth() + 1, s.getUTCDate()];
  let age = y - by;
  if (mo < bm || (mo === bm && d < bd)) age -= 1;
  return age;
}

/** 'YYYY-MM-DD'에 일수를 더한다(음수 가능). 시간대와 무관한 달력 계산. */
export function addDays(date: DateString, days: number): DateString {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) throw new Error(`invalid date: ${date}`);
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) + days * 24 * 60 * 60 * 1000;
  return format(new Date(t));
}
