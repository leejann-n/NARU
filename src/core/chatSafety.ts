import type { Cohort } from './types';

export type ContactKind = 'phone' | 'email' | 'url' | 'messenger';

const PHONE_LOCAL = /(?<![\d-])\(?0\d{1,2}\)?[-.\s]?\d{3,4}[-.\s]?\d{4}(?![\d-])/;
const PHONE_INTL = /(?<![\d-])\+\d{1,3}[-.\s]?\(?\d{1,3}\)?[-.\s]?\d{3,4}[-.\s]?\d{4}(?![\d-])/;
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const URL_RE = /(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(?:com|net|org|kr|jp|xyz|app|dev|link|info|biz)\b(?:\/\S*)?/i;
// 메신저 이름 + 구분자(: · @ · "아이디") + 3자 이상 ID, 또는 단독 @핸들
const MESSENGER_NAME = '(?:카카오톡|카톡|카카오|라인|line|인스타그램|인스타|instagram|insta|텔레그램|telegram|디스코드|discord|kakao|kakaotalk|ライン|インスタ|ツイッター|twitter)';
const MESSENGER_WITH_SEP = new RegExp(`${MESSENGER_NAME}\\s*(?:id|아이디|ID|アイディー)?\\s*[:：@]\\s*@?[A-Za-z0-9._-]{3,}`, 'i');
const MESSENGER_WITH_ID_WORD = new RegExp(`${MESSENGER_NAME}\\s*(?:id|아이디|ID)\\s*[:：]?\\s*@?[A-Za-z0-9._-]{3,}`, 'i');
const MESSENGER_NAME_THEN_HANDLE = new RegExp(`${MESSENGER_NAME}\\s*@[A-Za-z0-9._-]{3,}`, 'i');
// 한국어 메신저 이름 + 공백 + 숫자가 섞인 ID ("카톡 abc123")
const MESSENGER_KO_BARE = /(?:카카오톡|카톡|카카오|인스타그램|인스타|텔레그램|디스코드)\s+(?=[A-Za-z0-9._-]*\d)[A-Za-z0-9._-]{3,}/;
const HANDLE = /(?:^|\s)@[A-Za-z0-9._]{3,}/;

export function detectContact(rawText: string): { found: boolean; kinds: ContactKind[] } {
  // 전각 숫자 · 기호(０９０－…)를 반각으로 맞춘 뒤 검사한다.
  const text = rawText.normalize('NFKC');
  const kinds: ContactKind[] = [];
  if (PHONE_LOCAL.test(text) || PHONE_INTL.test(text)) kinds.push('phone');
  if (EMAIL.test(text)) kinds.push('email');
  // 이메일 주소의 도메인 부분이 url로 또 잡히지 않게, 이메일을 지운 뒤 검사
  const withoutEmail = text.replace(new RegExp(EMAIL.source, 'g'), ' ');
  if (URL_RE.test(withoutEmail)) kinds.push('url');
  if (MESSENGER_WITH_SEP.test(text) || MESSENGER_WITH_ID_WORD.test(text) || MESSENGER_NAME_THEN_HANDLE.test(text) || MESSENGER_KO_BARE.test(text) || HANDLE.test(text)) {
    kinds.push('messenger');
  }
  return { found: kinds.length > 0, kinds };
}

/** X-09: 성인은 보내기 전 경고(보낼 수는 있음), 미성년은 전송 차단 (C6 · X7). */
export function chatSafetyDecision(text: string, cohort: Cohort): { action: 'allow' | 'warn' | 'block'; kinds: ContactKind[] } {
  const { found, kinds } = detectContact(text);
  if (!found) return { action: 'allow', kinds: [] };
  return { action: cohort === 'minor' ? 'block' : 'warn', kinds };
}
