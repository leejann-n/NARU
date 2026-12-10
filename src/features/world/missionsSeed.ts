// 상황 학습(L-01~L-10) 시드: 미션 11개 × 표현 언어 2개. 자연스러운 한국어 · 일본어.
import type { Language } from '@/core/types';

export type Naturalness = 'natural' | 'stiff' | 'awkward';

export interface LangPack {
  natural: string;
  stiff: string;
  awkward: string;
  /** 원어민이 알려 주는 또 다른 자연스러운 표현 */
  alt: string;
  tip: { ko: string; ja: string };
}

export interface MissionSeed {
  id: string;
  category: string;
  adultOnly?: boolean;
  situation_ko: string;
  situation_ja: string;
  /** 표현 언어: ja = 일본어를 배우는 사람(모국어 한국어)이 보는 표현 */
  pack: Record<Language, LangPack>;
}

export const CATEGORIES = ['anime', 'cafe', 'travel', 'game', 'fashion', 'food', 'school', 'work', 'friends', 'shopping'] as const;
export type Category = (typeof CATEGORIES)[number];

export const MISSION_SEEDS: MissionSeed[] = [
  {
    id: 'm-anime', category: 'anime', situation_ko: '좋아하는 애니를 소개하기', situation_ja: '好きなアニメを紹介する',
    pack: {
      ja: { natural: '最近、このアニメにハマってるんだ。', stiff: '私は最近、このアニメを大変好んで視聴しております。', awkward: '最近このアニメが好きするです。', alt: 'このアニメ、めっちゃ面白いからぜひ見て！', tip: { ko: '「ハマる」는 푹 빠졌다는 뜻의 구어예요. 친구 사이에서 자주 써요.', ja: '「ハマる」は夢中になっているという意味の口語です。' } },
      ko: { natural: '요즘 이 애니에 푹 빠졌어요.', stiff: '저는 최근 이 애니메이션을 매우 선호하여 시청하고 있습니다.', awkward: '요즘 이 애니를 좋아해하고 있어요.', alt: '이 애니 진짜 재미있으니까 꼭 봐 보세요!', tip: { ko: '「푹 빠지다」는 무언가에 크게 빠졌을 때 쓰는 자연스러운 표현이에요.', ja: '「푹 빠지다」は何かに夢中になったときの自然な言い方です。' } },
    },
  },
  {
    id: 'm-cafe', category: 'cafe', situation_ko: '카페에서 음료 주문하기', situation_ja: 'カフェでドリンクを注文する',
    pack: {
      ja: { natural: 'アイスラテをひとつください。', stiff: 'アイスラテを一つ注文させていただきたく存じます。', awkward: 'アイスラテを私にください。', alt: 'アイスラテ、Mサイズでお願いします。', tip: { ko: '주문은 「～をください」「～でお願いします」가 가장 자연스러워요.', ja: '注文は「～をください」「～でお願いします」が自然です。' } },
      ko: { natural: '아이스 라테 한 잔 주세요.', stiff: '아이스 라테 한 잔을 주문하고자 합니다.', awkward: '아이스 라테를 나에게 주세요.', alt: '아이스 라테 M 사이즈로 부탁드려요.', tip: { ko: '주문할 때는 「～ 주세요」가 가장 자연스러워요.', ja: '注文には「～ 주세요」が一番自然です。' } },
    },
  },
  {
    id: 'm-direction', category: 'travel', situation_ko: '길을 물어보기', situation_ja: '道をたずねる',
    pack: {
      ja: { natural: 'すみません、駅はどこですか？', stiff: '恐れ入りますが、最寄りの鉄道駅の所在地をご教示願います。', awkward: '駅はどこにありますますか？', alt: 'あの、駅に行きたいんですが…。', tip: { ko: '말을 걸 때는 「すみません」으로 시작하면 자연스러워요.', ja: '話しかけるときは「すみません」から始めると自然です。' } },
      ko: { natural: '저기요, 역이 어디예요?', stiff: '실례지만 가장 가까운 철도역의 위치를 알려 주십시오.', awkward: '역은 어디에 있습니다요?', alt: '저기, 역에 가고 싶은데요…', tip: { ko: '말을 걸 때 「저기요」로 시작하면 자연스러워요.', ja: '話しかけるときは「저기요」から始めると自然です。' } },
    },
  },
  {
    id: 'm-game', category: 'game', situation_ko: '친구에게 같이 게임하자고 말하기', situation_ja: '友だちをゲームに誘う',
    pack: {
      ja: { natural: '今夜、一緒にゲームしない？', stiff: '今夜、共にゲームをいたしませんか。', awkward: '今夜ゲームを一緒にするのですか？', alt: '今日ひま？ゲームやろうよ！', tip: { ko: '친구에게는 「～しない？」「～やろうよ」처럼 편하게 말해요.', ja: '友だちには「～しない？」「～やろうよ」のように気軽に言います。' } },
      ko: { natural: '오늘 밤에 같이 게임할래?', stiff: '오늘 밤에 함께 게임을 하시겠습니까?', awkward: '오늘 밤 게임을 같이 합니까?', alt: '오늘 한가해? 게임하자!', tip: { ko: '친구에게는 「～할래?」「～하자」처럼 편하게 말해요.', ja: '友だちには「～할래?」「～하자」のように気軽に言います。' } },
    },
  },
  {
    id: 'm-fashion', category: 'fashion', situation_ko: '옷이 어울리는지 물어보기', situation_ja: '服が似合うか聞く',
    pack: {
      ja: { natural: 'この服、似合うかな？', stiff: 'この衣服は私に適合していると思われますか。', awkward: 'この服は似合うですか？', alt: 'これ、どう思う？正直に教えて！', tip: { ko: '「似合う」는 옷이 어울린다는 뜻이에요. 「～かな？」로 가볍게 물어요.', ja: '「似合う」は服が合っているという意味。「～かな？」で気軽に聞けます。' } },
      ko: { natural: '이 옷 나한테 어울려?', stiff: '이 의복이 저에게 적합하다고 생각하십니까?', awkward: '이 옷은 어울림입니까?', alt: '이거 어때? 솔직하게 말해 줘!', tip: { ko: '「어울려?」는 옷이나 스타일이 잘 맞는지 가볍게 물을 때 써요.', ja: '「어울려?」は服やスタイルが合うか気軽に聞くときに使います。' } },
    },
  },
  {
    id: 'm-restaurant', category: 'food', situation_ko: '식당에서 추천 메뉴 묻기', situation_ja: 'レストランでおすすめを聞く',
    pack: {
      ja: { natural: 'おすすめは何ですか？', stiff: '貴店におけるお勧めの料理を伺いたく存じます。', awkward: 'おすすめは何だったでしょうか何ですか？', alt: 'ここの名物って何ですか？', tip: { ko: '「おすすめ」는 추천이라는 뜻이에요. 식당에서 가장 흔한 질문이에요.', ja: '「おすすめ」は推薦という意味。お店でいちばんよく使う質問です。' } },
      ko: { natural: '추천 메뉴가 뭐예요?', stiff: '귀 식당의 추천 요리를 여쭙고자 합니다.', awkward: '추천은 무엇이었습니까요?', alt: '여기 대표 메뉴가 뭐예요?', tip: { ko: '「추천 메뉴」는 식당에서 가장 흔하게 쓰는 표현이에요.', ja: '「추천 메뉴」はお店でいちばんよく使う表現です。' } },
    },
  },
  {
    id: 'm-school', category: 'school', situation_ko: '반 친구에게 숙제를 물어보기', situation_ja: 'クラスメートに宿題を聞く',
    pack: {
      ja: { natural: '宿題、どこからだっけ？', stiff: '宿題の範囲についてご教示いただけますでしょうか。', awkward: '宿題はどこですかからですか？', alt: 'ねえ、今日の宿題って何ページ？', tip: { ko: '「～だっけ？」는 기억을 더듬으며 묻는 말투예요.', ja: '「～だっけ？」は記憶をたどりながら聞く言い方です。' } },
      ko: { natural: '숙제 어디서부터였지?', stiff: '숙제의 범위에 대해 알려 주시겠습니까?', awkward: '숙제는 어디입니까부터예요?', alt: '야, 오늘 숙제 몇 쪽이야?', tip: { ko: '「～였지?」는 기억을 더듬으며 묻는 말투예요.', ja: '「～였지?」は記憶をたどりながら聞く言い方です。' } },
    },
  },
  {
    id: 'm-work', category: 'work', situation_ko: '퇴근하면서 동료에게 인사하기', situation_ja: '退勤するとき同僚にあいさつする',
    pack: {
      ja: { natural: 'お先に失礼します。お疲れさまでした。', stiff: '本日の業務を終了いたしましたので退社させていただきます。', awkward: '私は帰るです。さようなら。', alt: 'お疲れさまです。お先に失礼しますね。', tip: { ko: '퇴근 인사는 「お先に失礼します」가 정해진 표현이에요.', ja: '退勤のあいさつは「お先に失礼します」が定番です。' } },
      ko: { natural: '먼저 가 보겠습니다. 수고하셨습니다.', stiff: '금일 업무를 종료하였으므로 퇴근하겠습니다.', awkward: '저는 갑니다요. 안녕히.', alt: '수고하셨어요. 먼저 들어갈게요!', tip: { ko: '퇴근 인사는 「먼저 가 보겠습니다」가 가장 무난해요.', ja: '退勤のあいさつは「먼저 가 보겠습니다」が無難です。' } },
    },
  },
  {
    id: 'm-toast', category: 'friends', adultOnly: true, situation_ko: '술자리에서 건배 제안하기', situation_ja: '飲み会で乾杯を提案する',
    pack: {
      ja: { natural: 'それじゃ、乾杯しよう！', stiff: '僭越ながら、乾杯の音頭を取らせていただきます。', awkward: '乾杯をするのをしましょう。', alt: 'みんな、グラス持った？乾杯！', tip: { ko: '술자리 건배는 「乾杯！」 한마디면 충분해요.', ja: '飲み会の乾杯は「乾杯！」の一言で十分です。' } },
      ko: { natural: '자, 다 같이 건배해요!', stiff: '외람되오나 건배 제의를 드리겠습니다.', awkward: '건배를 하는 것을 합시다.', alt: '다들 잔 들었죠? 건배!', tip: { ko: '술자리 건배는 「건배!」 한마디면 충분해요.', ja: '飲み会の乾杯は「건배!」の一言で十分です。' } },
    },
  },
  {
    id: 'm-meetagain', category: 'friends', situation_ko: '다음에 또 놀자고 말하기', situation_ja: 'また遊ぼうと言う',
    pack: {
      ja: { natural: 'また今度、遊ぼうね。', stiff: '今後また、お会いする機会を設けたく存じます。', awkward: '次にまた遊ぶことをしましょう。', alt: '今日は楽しかった！また誘ってね。', tip: { ko: '헤어질 때 「また今度」를 붙이면 따뜻하게 들려요.', ja: '別れ際に「また今度」を付けると温かい印象になります。' } },
      ko: { natural: '다음에 또 같이 놀아요.', stiff: '향후 다시 만날 기회를 마련하고자 합니다.', awkward: '다음에 또 노는 것을 합시다.', alt: '오늘 진짜 즐거웠어요! 또 불러 줘요.', tip: { ko: '헤어질 때 「다음에 또」를 붙이면 따뜻하게 들려요.', ja: '別れ際に「다음에 또」を付けると温かい印象になります。' } },
    },
  },
  {
    id: 'm-shop', category: 'shopping', situation_ko: '옷 가게에서 사이즈 묻기', situation_ja: '服屋でサイズをたずねる',
    pack: {
      ja: { natural: 'これの、Mサイズはありますか？', stiff: 'こちらの商品のMサイズの在庫を確認していただけますでしょうか。', awkward: 'これはMサイズがありますですか？', alt: 'ちょっと小さいので、ひとつ上のサイズありますか？', tip: { ko: '「～はありますか？」는 가게에서 재고를 물을 때 쓰는 기본 표현이에요.', ja: '「～はありますか？」はお店で在庫を聞くときの基本表現です。' } },
      ko: { natural: '이거 M 사이즈 있어요?', stiff: '이 상품의 M 사이즈 재고를 확인해 주실 수 있으십니까?', awkward: '이것은 M 사이즈가 있습니다요?', alt: '좀 작아서 한 치수 큰 거 있어요?', tip: { ko: '「～ 있어요?」는 가게에서 재고를 물을 때 쓰는 기본 표현이에요.', ja: '「～ 있어요?」はお店で在庫を聞くときの基本表現です。' } },
    },
  },
];
