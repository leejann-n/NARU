// 데모 시드: 자연스러운 한국어 · 일본어 데이터 (모든 사람 · 데이터는 데모 — ADR-004).
import type { Language } from '@/core/types';

export interface SeedSentence {
  language: Language;
  text: string;
  meaning_ko: string;
  meaning_ja: string;
  usage_ko: string;
  usage_ja: string;
}

/** 오늘의 한 문장: 학습 언어별 10문장을 날짜로 순환한다. */
export const SENTENCES: Record<Language, SeedSentence[]> = {
  ja: [
    { language: 'ja', text: 'お疲れさまです。', meaning_ko: '수고하셨습니다.', meaning_ja: '仕事の後などに交わす、ねぎらいの挨拶。', usage_ko: '퇴근할 때나 일을 마친 사람에게 건네는 인사예요.', usage_ja: '' },
    { language: 'ja', text: '今日はいい天気ですね。', meaning_ko: '오늘은 날씨가 좋네요.', meaning_ja: '', usage_ko: '가볍게 말을 걸 때 가장 흔한 첫마디예요.', usage_ja: '' },
    { language: 'ja', text: 'ちょっと待ってくださいね。', meaning_ko: '잠깐만 기다려 주세요.', meaning_ja: '', usage_ko: '문장 끝의 「ね」가 부드러운 느낌을 줘요.', usage_ja: '' },
    { language: 'ja', text: 'おすすめは何ですか？', meaning_ko: '추천 메뉴는 뭐예요?', meaning_ja: '', usage_ko: '식당이나 카페에서 바로 쓸 수 있어요.', usage_ja: '' },
    { language: 'ja', text: 'もう一度言ってもらえますか？', meaning_ko: '한 번 더 말해 주시겠어요?', meaning_ja: '', usage_ko: '잘 못 알아들었을 때 정중하게 부탁하는 표현이에요.', usage_ja: '' },
    { language: 'ja', text: '会えてうれしいです。', meaning_ko: '만나서 반가워요.', meaning_ja: '', usage_ko: '처음 만난 친구에게 건네기 좋아요.', usage_ja: '' },
    { language: 'ja', text: 'これ、いくらですか？', meaning_ko: '이거 얼마예요?', meaning_ja: '', usage_ko: '쇼핑할 때 가장 먼저 쓰는 말이에요.', usage_ja: '' },
    { language: 'ja', text: '駅はどこですか？', meaning_ko: '역은 어디예요?', meaning_ja: '', usage_ko: '길을 물을 때 쓰는 기본 문장이에요.', usage_ja: '' },
    { language: 'ja', text: '最近、ハマっていることはありますか？', meaning_ko: '요즘 빠져 있는 게 있어요?', meaning_ja: '', usage_ko: '「ハマる」는 무언가에 푹 빠졌다는 뜻의 구어예요.', usage_ja: '' },
    { language: 'ja', text: 'また今度、ゆっくり話しましょう。', meaning_ko: '다음에 천천히 이야기해요.', meaning_ja: '', usage_ko: '대화를 기분 좋게 마무리할 때 써요.', usage_ja: '' },
  ],
  ko: [
    { language: 'ko', text: '오늘도 수고했어요.', meaning_ko: '', meaning_ja: '今日もお疲れさまでした。', usage_ko: '', usage_ja: '一日の終わりに、相手をねぎらう気持ちを込めて言います。' },
    { language: 'ko', text: '잠깐만 기다려 주세요.', meaning_ko: '', meaning_ja: 'ちょっと待ってください。', usage_ko: '', usage_ja: '「～주세요」は丁寧なお願いの形です。' },
    { language: 'ko', text: '이거 하나 주세요.', meaning_ko: '', meaning_ja: 'これを一つください。', usage_ko: '', usage_ja: 'お店で注文するときの基本の一言です。' },
    { language: 'ko', text: '정말 맛있어요!', meaning_ko: '', meaning_ja: '本当においしいです！', usage_ko: '', usage_ja: '食事のあとに伝えると喜ばれます。' },
    { language: 'ko', text: '천천히 말해 주실 수 있어요?', meaning_ko: '', meaning_ja: 'ゆっくり話してもらえますか？', usage_ko: '', usage_ja: '聞き取れないときに便利な表現です。' },
    { language: 'ko', text: '만나서 반가워요.', meaning_ko: '', meaning_ja: 'お会いできてうれしいです。', usage_ko: '', usage_ja: '初対面のあいさつの定番です。' },
    { language: 'ko', text: '화장실이 어디예요?', meaning_ko: '', meaning_ja: 'トイレはどこですか？', usage_ko: '', usage_ja: '旅行でよく使います。' },
    { language: 'ko', text: '요즘 뭐가 제일 재미있어요?', meaning_ko: '', meaning_ja: '最近、何がいちばん楽しいですか？', usage_ko: '', usage_ja: '友だちとの雑談の入り口になります。' },
    { language: 'ko', text: '다음에 또 만나요.', meaning_ko: '', meaning_ja: 'また今度会いましょう。', usage_ko: '', usage_ja: '別れ際に気軽に使えます。' },
    { language: 'ko', text: '도와줘서 고마워요.', meaning_ko: '', meaning_ja: '助けてくれてありがとう。', usage_ko: '', usage_ja: '感謝を伝える基本の言い方です。' },
  ],
};

export interface SeedMission {
  id: string;
  category: string;
  situation_ko: string;
  situation_ja: string;
}

export const MISSIONS: SeedMission[] = [
  { id: 'm-cafe', category: 'cafe', situation_ko: '카페에서 음료 주문하기', situation_ja: 'カフェでドリンクを注文する' },
  { id: 'm-direction', category: 'travel', situation_ko: '길을 물어보기', situation_ja: '道をたずねる' },
  { id: 'm-intro', category: 'meeting', situation_ko: '처음 만난 사람에게 자기소개하기', situation_ja: '初めて会う人に自己紹介する' },
  { id: 'm-shop', category: 'shopping', situation_ko: '옷 가게에서 사이즈 묻기', situation_ja: '服屋でサイズをたずねる' },
  { id: 'm-restaurant', category: 'food', situation_ko: '식당에서 추천 메뉴 묻기', situation_ja: 'レストランでおすすめを聞く' },
  { id: 'm-hobby', category: 'talk', situation_ko: '취미에 대해 이야기하기', situation_ja: '趣味について話す' },
  { id: 'm-hotel', category: 'travel', situation_ko: '숙소 체크인하기', situation_ja: 'ホテルでチェックインする' },
  { id: 'm-transit', category: 'travel', situation_ko: '지하철 환승 물어보기', situation_ja: '電車の乗り換えをたずねる' },
  { id: 'm-weather', category: 'talk', situation_ko: '날씨로 가볍게 말 걸기', situation_ja: '天気の話で気軽に話しかける' },
  { id: 'm-thanks', category: 'talk', situation_ko: '도움에 감사 전하기', situation_ja: '助けてもらったお礼を伝える' },
];

export interface SeedSlang {
  id: string;
  language: Language;
  term: string;
  meaning_ko: string;
  meaning_ja: string;
  example: string;
}

export const SLANG: SeedSlang[] = [
  { id: 's1', language: 'ja', term: 'エモい', meaning_ko: '감성적이고 뭉클한 느낌', meaning_ja: '心にじんとくる感じ', example: 'この曲、めっちゃエモい。' },
  { id: 's2', language: 'ja', term: '推し', meaning_ko: '내가 응원하는 최애', meaning_ja: '応援している人やもの', example: '私の推しは今日も尊い。' },
  { id: 's3', language: 'ja', term: 'ガチ', meaning_ko: '진심, 진짜', meaning_ja: '本気', example: 'ガチで間に合わないかも。' },
  { id: 's4', language: 'ko', term: '갓생', meaning_ko: '부지런하고 알찬 삶', meaning_ja: '充実していて規則正しい生活', example: '이번 달은 갓생 살아 볼래.' },
  { id: 's5', language: 'ko', term: '최애', meaning_ko: '가장 좋아하는 것', meaning_ja: '一番好きなもの・人', example: '내 최애 카페야.' },
  { id: 's6', language: 'ko', term: '맛집', meaning_ko: '맛있는 가게', meaning_ja: 'おいしいお店', example: '여기 진짜 맛집이야.' },
];

export interface SeedPerson {
  id: string;
  nickname: string;
  country: 'kr' | 'jp';
  native: Language;
  level: string;
  cohort: 'minor' | 'adult';
  interests: string[];
  bio_ko: string;
  bio_ja: string;
  rp: number;
}

/** 데모 사람들(모두 데모). 미성년과 성인은 서로 보이지 않는다. */
export const PEOPLE: SeedPerson[] = [
  { id: 'p-haru', nickname: '하루', country: 'kr', native: 'ko', level: 'advanced', cohort: 'adult', interests: ['music', 'cafe', 'travel'], bio_ko: '카페 투어와 J-POP을 좋아해요.', bio_ja: 'カフェ巡りとJ-POPが好きです。', rp: 86 },
  { id: 'p-minji', nickname: '민지', country: 'kr', native: 'ko', level: 'advanced', cohort: 'adult', interests: ['drama', 'food'], bio_ko: '일본 드라마를 보면서 일본어를 공부해요.', bio_ja: '日本のドラマで日本語を勉強しています。', rp: 52 },
  { id: 'p-sakura', nickname: 'さくら', country: 'jp', native: 'ja', level: 'advanced', cohort: 'adult', interests: ['kpop', 'food', 'travel'], bio_ko: '', bio_ja: '韓国のカフェとK-POPが大好きです。', rp: 94 },
  { id: 'p-yuto', nickname: 'ゆうと', country: 'jp', native: 'ja', level: 'intermediate_plus', interests: ['game', 'anime'], cohort: 'adult', bio_ko: '', bio_ja: 'ゲームと韓国語の勉強が趣味です。', rp: 41 },
  { id: 'p-mio', nickname: 'みお', country: 'jp', native: 'ja', level: 'advanced', cohort: 'adult', interests: ['fashion', 'music'], bio_ko: '', bio_ja: 'ソウルのファッションが好きです。', rp: 67 },
  { id: 'p-jiho', nickname: '지호', country: 'kr', native: 'ko', level: 'advanced', cohort: 'adult', interests: ['game', 'sports'], bio_ko: '일본 여행 준비 중이에요!', bio_ja: '日本旅行の準備中です！', rp: 38 },
  { id: 'p-yena', nickname: '예나', country: 'kr', native: 'ko', level: 'advanced', cohort: 'minor', interests: ['kpop', 'drawing'], bio_ko: '그림 그리는 걸 좋아해요.', bio_ja: '絵を描くのが好きです。', rp: 33 },
  { id: 'p-riku', nickname: 'りく', country: 'jp', native: 'ja', level: 'advanced', cohort: 'minor', interests: ['anime', 'music'], bio_ko: '', bio_ja: 'アニメと音楽が好きな高校生です。', rp: 29 },
  { id: 'p-nana', nickname: 'なな', country: 'jp', native: 'ja', level: 'intermediate_plus', interests: ['kpop', 'drawing'], cohort: 'minor', bio_ko: '', bio_ja: '韓国語でイラストの話がしたいです。', rp: 21 },
  { id: 'p-seoyun', nickname: '서윤', country: 'kr', native: 'ko', level: 'advanced', cohort: 'minor', interests: ['anime', 'game'], bio_ko: '애니 좋아하는 친구 찾아요.', bio_ja: 'アニメ好きの友達を探しています。', rp: 24 },
];

export interface SeedAiCharacter {
  id: string;
  name_ko: string;
  name_ja: string;
  role_ko: string;
  role_ja: string;
  minor_ok: boolean;
  language: Language;
}

export const AI_CHARACTERS: SeedAiCharacter[] = [
  { id: 'ai-cafe', name_ko: '카페 점원 하나', name_ja: 'カフェ店員 ハナ', role_ko: '주문 연습', role_ja: '注文の練習', minor_ok: true, language: 'ko' },
  { id: 'ai-guide', name_ko: '길 안내 소라', name_ja: '道案内 ソラ', role_ko: '길 묻기 연습', role_ja: '道をたずねる練習', minor_ok: true, language: 'ja' },
  { id: 'ai-friend', name_ko: '수다 친구 미나', name_ja: 'おしゃべり友だち ミナ', role_ko: '일상 대화', role_ja: '日常会話', minor_ok: false, language: 'ko' },
  { id: 'ai-biz', name_ko: '회사 선배 다카하시', name_ja: '会社の先輩 高橋', role_ko: '비즈니스 표현', role_ja: 'ビジネス表現', minor_ok: false, language: 'ja' },
];

export type DemoAccountKey = 'kr_adult' | 'jp_adult' | 'kr_minor' | 'admin';

export interface DemoAccount {
  key: DemoAccountKey;
  id: string;
  email: string;
  nickname: string;
  country: 'kr' | 'jp';
  native: Language;
  cohort: 'minor' | 'adult';
  birth_date: string;
  level: string;
  interests: string[];
  admin?: boolean;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  { key: 'kr_adult', id: 'demo-kr-adult', email: 'kr.adult@naru.demo', nickname: '지우', country: 'kr', native: 'ko', cohort: 'adult', birth_date: '1999-04-12', level: 'beginner', interests: ['travel', 'food', 'music'] },
  { key: 'jp_adult', id: 'demo-jp-adult', email: 'jp.adult@naru.demo', nickname: 'あおい', country: 'jp', native: 'ja', cohort: 'adult', birth_date: '1998-09-03', level: 'intermediate', interests: ['kpop', 'cafe', 'drama'] },
  { key: 'kr_minor', id: 'demo-kr-minor', email: 'kr.minor@naru.demo', nickname: '다은', country: 'kr', native: 'ko', cohort: 'minor', birth_date: '2010-06-20', level: 'beginner', interests: ['anime', 'drawing', 'game'] },
  { key: 'admin', id: 'demo-admin', email: 'admin@naru.demo', nickname: 'naru_staff', country: 'kr', native: 'ko', cohort: 'adult', birth_date: '1990-01-15', level: 'advanced', interests: ['music'], admin: true },
];
