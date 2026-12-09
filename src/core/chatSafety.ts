import type { Cohort } from './types';

export type ContactKind = 'phone' | 'email' | 'url' | 'messenger';

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const URL_RE = /(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(?:com|net|org|kr|jp|xyz|app|dev|link|info|biz)\b(?:\/\S*)?/i;

// ── 전화번호: 구분자를 걷어 낸 숫자가 9자리 이상 이어지면 전화번호 ──
export const PHONE_MIN_DIGITS = 9;
const KO_DIGITS: Record<string, string> = {
  공: '0', 영: '0', 일: '1', 이: '2', 삼: '3', 사: '4', 오: '5', 육: '6', 칠: '7', 팔: '8', 구: '9',
};
// 날짜(2026.12.09) · 시각(12:30)은 전화번호가 아니므로 숫자 이어붙이기 전에 끊는다
const DATE_LIKE = /\d{4}[-./]\d{1,2}[-./]\d{1,2}|\d{1,2}:\d{2}(?::\d{2})?/g;
// 숫자 사이에 공백 · 하이픈 · 점 · 괄호가 끼어도 한 덩어리로 본다
const DIGIT_RUN = /\d(?:[\s\-.()]*\d)+/g;

function hasPhoneNumber(text: string): boolean {
  const normalized = text
    .replace(/[공영일이삼사오육칠팔구]/g, (c) => KO_DIGITS[c]!)
    .replace(DATE_LIKE, ' | ');
  return (normalized.match(DIGIT_RUN) ?? []).some((run) => run.replace(/\D/g, '').length >= PHONE_MIN_DIGITS);
}

// ── 메신저 ID ──
// "line" · "라인" 단독, 일반 단어는 잡지 않는다. 이름 + (id/아이디) + ID 토큰, 또는 이름 + 구분자(:·@) 바로 뒤의 ID 토큰만.
const BRANDS = '(?:카카오톡|카톡|카카오|인스타그램|인스타|텔레그램|디스코드|트위터|instagram|insta|telegram|discord|kakaotalk|kakao|twitter|インスタ|ツイッター)';
const WITH_LINE = `(?:${BRANDS}|line|라인|ライン)`;
const ID_TOKEN = '@?[A-Za-z0-9._-]{3,}';
// 숫자 · _ · . 중 하나를 포함한 ID 꼴 (일반 영단어 오탐 방지)
const ID_LIKE = (min: number) => `@?(?=[A-Za-z0-9._-]*[\\d_.])[A-Za-z0-9._-]{${min},}`;
// ① 이름 + id/아이디 + (선택 :) + 토큰   예) line id abc123 · lineid:abc · 라인 아이디 abc · 카톡 아이디 naru_1
const M_ID_WORD = new RegExp(`${WITH_LINE}\\s*(?:id|아이디|アイディー)\\s*[:：]?\\s*${ID_TOKEN}`, 'i');
// ② 이름 + 구분자 바로 뒤 ID 꼴 토큰 (공백 없음)   예) LINE:abc_12 · 인스타 @naru.official
const M_SEP = new RegExp(`${WITH_LINE}\\s*[:：@]${ID_LIKE(3)}`, 'i');
// ③ 한국어 · 일본어 이름 + 공백 + ID 꼴 토큰   예) 카톡 abc123 · ライン abc123 (영어 line · 한국어 라인은 제외)
const M_BARE = new RegExp(`(?:카카오톡|카톡|카카오|인스타그램|인스타|텔레그램|디스코드|インスタ|ライン)\\s+${ID_LIKE(4)}`);
const HANDLE = /(?:^|\s)@[A-Za-z0-9._]{3,}/;

export function detectContact(rawText: string): { found: boolean; kinds: ContactKind[] } {
  // 전각 숫자 · 기호(０９０－…)를 반각으로 맞춘 뒤 검사한다.
  const text = rawText.normalize('NFKC');
  const kinds: ContactKind[] = [];
  if (hasPhoneNumber(text)) kinds.push('phone');
  if (EMAIL.test(text)) kinds.push('email');
  // 이메일 주소의 도메인 부분이 url로 또 잡히지 않게, 이메일을 지운 뒤 검사
  const withoutEmail = text.replace(new RegExp(EMAIL.source, 'g'), ' ');
  if (URL_RE.test(withoutEmail)) kinds.push('url');
  if (M_ID_WORD.test(text) || M_SEP.test(text) || M_BARE.test(text) || HANDLE.test(text)) kinds.push('messenger');
  return { found: kinds.length > 0, kinds };
}

/** X-09: 성인은 보내기 전 경고(보낼 수는 있음), 미성년은 전송 차단 (C6 · X7). */
export function chatSafetyDecision(text: string, cohort: Cohort): { action: 'allow' | 'warn' | 'block'; kinds: ContactKind[] } {
  const { found, kinds } = detectContact(text);
  if (!found) return { action: 'allow', kinds: [] };
  return { action: cohort === 'minor' ? 'block' : 'warn', kinds };
}
