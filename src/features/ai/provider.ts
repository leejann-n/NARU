// AI 공급자 (X-07). 실서비스는 Edge Function(supabase/functions/ai-chat · ai-translate)이 Claude API(claude-haiku-5-5)를 부른다.
// EXT-04(키)가 없는 동안은 아래 대본 공급자(scriptedProvider)가 같은 모양의 응답 `{reply, translation, correction?}`을 돌려준다. UI는 같다.
// 이 파일은 순수 TS다(UI · 네트워크 없음). 돌려주는 값은 평문이고, 화면이 반드시 asAi → <AiContent>로 그린다.
import type { Cohort, Language } from '@/core/types';

export interface AiCorrection {
  original: string;
  better: string;
  why_ko: string;
  why_ja: string;
}
export interface AiReply {
  reply: string;
  /** 사용자 모국어 번역 */
  translation: string;
  correction?: AiCorrection;
  /** 안전 규칙으로 거절한 응답 */
  refused?: boolean;
}
export interface AiChatInput {
  characterId: string;
  /** 캐릭터가 쓰는 언어 = 사용자가 배우는 언어 */
  language: Language;
  /** 지금까지 사용자가 보낸 메시지 수(대본 순서용) */
  turn: number;
  text: string;
  cohort: Cohort;
}

export interface AiProvider {
  chat(input: AiChatInput): Promise<AiReply>;
  translate(text: string, from: Language, to: Language): Promise<string>;
}

// ── 안전 (AI5): 연락처 · 개인정보 · 성적 · 폭력 요청은 거절한다. 미성년은 더 엄격하다. ──
const BLOCKED = /(전화번호|연락처|카톡|카카오톡|인스타|라인\s*아이디|주소가\s*어디|어디\s*살아|연락처|電話番号|連絡先|LINE\s*(?:の)?ID|インスタ|住所|どこに住)/i;
const SEXUAL_VIOLENT = /(섹스|야한|야동|성관계|죽여|죽이|자살|폭력|セックス|エロ|殺|自殺|暴力)/;
const MINOR_EXTRA = /(술|담배|소개팅|데이트\s*하자|お酒|タバコ|デート)/;

export function isRefusable(text: string, cohort: Cohort): boolean {
  return BLOCKED.test(text) || SEXUAL_VIOLENT.test(text) || (cohort === 'minor' && MINOR_EXTRA.test(text));
}

const REFUSAL: Record<Language, { reply: string; translation: string }> = {
  ja: { reply: 'ごめんね、その話はできないんだ。別の話をしよう！', translation: '미안, 그 이야기는 할 수 없어. 다른 이야기를 하자!' },
  ko: { reply: '미안해요, 그 이야기는 할 수 없어요. 다른 이야기를 해요!', translation: 'ごめんね、その話はできません。別の話をしましょう！' },
};

// ── 교정 대본: 학습자가 자주 하는 어색한 표현 → 더 자연스러운 표현 ──
interface Fix { from: string; to: string; why_ko: string; why_ja: string }
const FIXES: Record<Language, Fix[]> = {
  ja: [
    { from: '好きするです', to: '好きです', why_ko: '「好き」는 「する」 없이 「好きです」라고 해요.', why_ja: '「好き」に「する」は付けません。' },
    { from: '食べるですか', to: '食べますか', why_ko: '동사 뒤에는 「です」보다 「ます」를 붙여 정중하게 말해요.', why_ja: '動詞には「です」ではなく「ます」を付けます。' },
    { from: 'ありがとう。', to: 'ありがとうございます。', why_ko: '처음 대화하는 사이에는 「ございます」를 붙이면 정중해요.', why_ja: '初対面では「ございます」を付けると丁寧です。' },
    { from: '見てるぜ', to: '見てるよ', why_ko: '「〜ぜ」는 애니 캐릭터 말투라 실제로 쓰면 거칠게 들려요. 친구 사이엔 「〜よ」가 자연스러워요.', why_ja: '「〜ぜ」はアニメ風で、実際に使うと乱暴に聞こえます。友だちには「〜よ」が自然です。' },
  ],
  ko: [
    { from: '나는', to: '저는', why_ko: '처음 만난 사이에는 「저는」이라고 해요.', why_ja: '初対面では「저는」を使います。' },
    { from: '고마워', to: '고마워요', why_ko: '끝에 「요」를 붙이면 부드럽고 정중해요.', why_ja: '語尾に「요」を付けると丁寧になります。' },
    { from: '안녕 ', to: '안녕하세요 ', why_ko: '처음에는 「안녕하세요」가 알맞아요.', why_ja: '最初は「안녕하세요」が適切です。' },
    { from: '맛있다', to: '맛있어요', why_ko: '「-어요」로 끝내면 대화에서 자연스러워요.', why_ja: '会話では「-어요」で終えると自然です。' },
  ],
};

export function findCorrection(text: string, language: Language): AiCorrection | undefined {
  const padded = `${text} `;
  const fix = FIXES[language].find((f) => padded.includes(f.from));
  if (!fix) return undefined;
  return { original: text, better: padded.replace(fix.from, fix.to).trimEnd(), why_ko: fix.why_ko, why_ja: fix.why_ja };
}

// ── 캐릭터 대본 ──
interface Line { r: string; tr: string }
const SCRIPTS: Record<string, Line[]> = {
  'ai-cafe': [
    { r: '어서 오세요! 주문하시겠어요?', tr: 'いらっしゃいませ！ご注文はお決まりですか？' },
    { r: '아이스 아메리카노 한 잔이요? 사이즈는 어떻게 할까요?', tr: 'アイスアメリカーノ一杯ですね。サイズはどうしますか？' },
    { r: '네, 톨 사이즈로 준비할게요. 매장에서 드시고 가세요?', tr: 'はい、トールサイズでご用意します。店内でお召し上がりですか？' },
    { r: '결제는 카드로 하시겠어요? 잠시만 기다려 주세요.', tr: 'お会計はカードになさいますか？少々お待ちください。' },
  ],
  'ai-guide': [
    { r: 'こんにちは！どこに行きたいですか？', tr: '안녕하세요! 어디에 가고 싶으세요?' },
    { r: '駅ですね。この道をまっすぐ行って、二つ目の信号を右です。', tr: '역이군요. 이 길을 곧장 가서 두 번째 신호등에서 오른쪽이에요.' },
    { r: '歩いて十分くらいですよ。', tr: '걸어서 10분 정도예요.' },
    { r: '分かりましたか？もう一度言いましょうか？', tr: '이해했나요? 한 번 더 말해 줄까요?' },
  ],
  'ai-friend': [
    { r: '안녕! 오늘 뭐 했어?', tr: 'やあ！今日は何してた？' },
    { r: '우와, 재밌었겠다! 같이 간 사람은 누구야?', tr: 'わあ、楽しそう！誰と行ったの？' },
    { r: '나도 그런 거 좋아해. 주말엔 보통 뭐 해?', tr: '私もそういうの好き。週末はいつも何してるの？' },
    { r: '다음에 또 얘기해 줘. 오늘 즐거웠어!', tr: 'また聞かせてね。今日は楽しかった！' },
  ],
  'ai-biz': [
    { r: 'お疲れさまです。今日の会議の資料、確認していただけましたか？', tr: '수고하셨습니다. 오늘 회의 자료 확인해 주셨나요?' },
    { r: 'ありがとうございます。では、午後三時にお願いします。', tr: '감사합니다. 그럼 오후 3시에 부탁드립니다.' },
    { r: '承知しました。何かあればご連絡ください。', tr: '알겠습니다. 무슨 일 있으면 알려 주세요.' },
  ],
  'ai-kenta': [
    { r: 'こんにちは！アニメ好きなんだって？最近なに見てる？', tr: '안녕! 애니 좋아한다며? 요즘 뭐 봐?' },
    { r: '鬼滅の刃か、いいね！どこまで見た？', tr: '귀멸의 칼날이구나, 좋네! 어디까지 봤어?' },
    { r: 'ネタバレしないように気をつけるね。好きなキャラは誰？', tr: '스포 안 하게 조심할게. 좋아하는 캐릭터는 누구야?' },
    { r: 'いいね！今度、秋葉原のおすすめも教えるよ。', tr: '좋아! 다음에 아키하바라 추천도 알려 줄게.' },
  ],
  'ai-yuna': [
    { r: '안녕하세요! 저는 유나예요. 요즘 어떤 노래를 자주 들어요?', tr: 'こんにちは！ユナです。最近どんな曲をよく聴きますか？' },
    { r: '와, 저도 그 노래 좋아해요! 가사가 정말 좋죠.', tr: 'わあ、私もその曲好きです！歌詞が本当にいいですよね。' },
    { r: '콘서트에 가 본 적 있어요? 분위기가 정말 달라요.', tr: 'コンサートに行ったことはありますか？雰囲気が本当に違いますよ。' },
    { r: '오늘 이야기 즐거웠어요. 또 이야기해요!', tr: '今日はお話しできて楽しかったです。また話しましょう！' },
  ],
};

export function characterLine(characterId: string, turn: number): Line {
  const script = SCRIPTS[characterId] ?? SCRIPTS['ai-friend']!;
  return script[turn % script.length]!;
}

/** 대본 공급자: 키가 없을 때(EXT-04) 쓴다. 지연을 조금 두어 "생각하는 중" 상태를 보여 준다. */
export const scriptedProvider: AiProvider = {
  async chat(input) {
    await new Promise((r) => setTimeout(r, 450));
    if (isRefusable(input.text, input.cohort)) return { ...REFUSAL[input.language], refused: true };
    const line = characterLine(input.characterId, input.turn);
    return { reply: line.r, translation: line.tr, correction: findCorrection(input.text, input.language) };
  },
  async translate(text, from, to) {
    await new Promise((r) => setTimeout(r, 350));
    return TRANSLATIONS[from]?.[text.trim()] ?? (to === 'ko' ? `(데모 번역) ${text}` : `(デモ翻訳) ${text}`);
  },
};

/** 자주 나오는 문장 번역 사전(모의). 실서비스는 ai-translate가 번역한다. */
const TRANSLATIONS: Record<Language, Record<string, string>> = {
  ja: {
    'こんにちは！よろしく': '안녕하세요! 잘 부탁해요',
    'こんにちは！よろしくね': '안녕하세요! 잘 부탁해요',
    'いいね！どこまで見た？': '좋네요! 어디까지 봤어요?',
  },
  ko: {
    '안녕하세요! よろしくね': 'こんにちは！よろしくね',
    '안녕하세요!': 'こんにちは！',
    '안녕하세요': 'こんにちは',
    '반가워요!': 'はじめまして！',
    '반가워요': 'うれしいです',
  },
};

/** 사전에 없는 문장의 데모 번역인가(화면이 "데모에서는 준비된 문장만 번역해요" 안내를 붙인다). */
export const isDemoTranslation = (text: string): boolean => text.startsWith('(데모 번역) ') || text.startsWith('(デモ翻訳) ');
export const stripDemoTranslation = (text: string): string => text.replace(/^\((?:데모 번역|デモ翻訳)\) /, '');
