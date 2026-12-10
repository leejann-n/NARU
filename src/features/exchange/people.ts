// 교류 추천용 데모 사람들(모두 데모, ADR-004). 기본 PEOPLE(seed.ts)에 그룹 · 언어 짝마다 16명이 되도록 더한다.
// 외모 · 나이 · 성별 필드는 만들지 않는다(X2).
import { INTEREST_IDS } from '@/features/auth/catalog';
import { PEOPLE, type SeedPerson } from '@/features/world/seed';

type Group = { cohort: 'minor' | 'adult'; native: 'ko' | 'ja'; names: string[] };

const GROUPS: Group[] = [
  { cohort: 'adult', native: 'ko', names: ['서연', '도윤', '수아', '준서', '하은', '지안', '민재', '채원', '현우', '유진', '태민', '소연', '지훈', '나은'] },
  { cohort: 'adult', native: 'ja', names: ['ゆい', 'はると', 'ひなた', 'そうた', 'あかり', 'れん', 'ここな', 'たくみ', 'りな', 'かいと', 'みく', 'だいち', 'なつき', 'しおん'] },
  { cohort: 'minor', native: 'ko', names: ['수빈', '지유', '하준', '서아', '도현', '예은', '시우', '나연', '유찬', '지아', '은우', '하린', '건우', '소율'] },
  { cohort: 'minor', native: 'ja', names: ['そら', 'めい', 'はるき', 'ことね', 'いつき', 'みゆ', 'あおと', 'ひより', 'りお', 'ゆず', 'たいが', 'さな', 'れお', 'ほのか'] },
];

const LEVELS = ['beginner', 'elementary_intermediate', 'intermediate_plus'];

/** 관심사별 한 줄 소개 (사람이 쓴 것처럼 자연스럽게). */
const BIO: Record<string, { ko: string; ja: string }> = {
  travel: { ko: '주말마다 근교로 여행을 가요.', ja: '週末はよく小旅行に出かけます。' },
  food: { ko: '맛집 찾아다니는 게 취미예요.', ja: 'おいしいお店を探すのが趣味です。' },
  music: { ko: '요즘 플레이리스트 만드는 데 빠졌어요.', ja: '最近プレイリスト作りにハマっています。' },
  drama: { ko: '드라마를 보면서 말투를 배워요.', ja: 'ドラマを見ながら話し方を学んでいます。' },
  movie: { ko: '영화 보고 감상 나누는 걸 좋아해요.', ja: '映画の感想を話し合うのが好きです。' },
  game: { ko: '게임하면서 새로운 친구를 사귀고 싶어요.', ja: 'ゲームを通して友だちを作りたいです。' },
  sports: { ko: '운동하고 나서 마시는 커피가 최고예요.', ja: '運動のあとのコーヒーが最高です。' },
  fashion: { ko: '옷 이야기를 하면 시간이 훌쩍 가요.', ja: '服の話をするとあっという間に時間が過ぎます。' },
  tech: { ko: '새로운 앱을 써 보는 게 즐거워요.', ja: '新しいアプリを試すのが楽しいです。' },
  books: { ko: '카페에서 책 읽는 시간을 좋아해요.', ja: 'カフェで本を読む時間が好きです。' },
  art: { ko: '틈날 때마다 그림을 그려요.', ja: '時間があるとよく絵を描いています。' },
  anime: { ko: '애니 이야기라면 밤새울 수 있어요.', ja: 'アニメの話なら一晩中できます。' },
};

function build(): SeedPerson[] {
  const out: SeedPerson[] = [];
  GROUPS.forEach((g, gi) => {
    g.names.forEach((nickname, i) => {
      const k = gi * 7 + i;
      const set = [INTEREST_IDS[(k * 5 + 1) % 12]!, INTEREST_IDS[(k * 7 + 4) % 12]!, INTEREST_IDS[(k * 3 + 8) % 12]!];
      const interests = [...new Set(set)];
      const bio = BIO[interests[0]!]!;
      out.push({
        id: `x-${g.cohort}-${g.native}-${i}`,
        nickname,
        country: g.native === 'ko' ? 'kr' : 'jp',
        native: g.native,
        level: LEVELS[(k + i) % 3]!,
        cohort: g.cohort,
        interests,
        bio_ko: g.native === 'ko' ? bio.ko : '',
        bio_ja: g.native === 'ja' ? bio.ja : '',
        rp: 10 + ((k * 13) % 80),
      });
    });
  });
  return out;
}

export const EXCHANGE_PEOPLE: SeedPerson[] = [...PEOPLE.map((p) => ({ ...p, level: p.level === 'advanced' ? 'intermediate_plus' : p.level })), ...build()];

export const personById = (id: string): SeedPerson | undefined => EXCHANGE_PEOPLE.find((p) => p.id === id);
