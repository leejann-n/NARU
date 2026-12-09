-- 로컬 · 데모용 시드. 모든 데모 계정은 is_demo = true (비밀번호 없음 → 로그인 불가). 실제 음성 파일 없음.
-- 데모 계정: 성인 한 · 일 각 8명 / 미성년 한 · 일 각 4명 (그룹 분리 테스트용) + 테스트 관리자 1명.

-- ── 계정 ────────────────────────────────────────────────
create temporary table _seed_people (idx int, country text, cohort text, nickname text, birth date);
insert into _seed_people values
  (1,  'kr', 'adult', '하루',    '1996-03-02'), (2,  'kr', 'adult', '서연',    '1994-07-21'), (3,  'kr', 'adult', '민준',    '1991-11-09'), (4,  'kr', 'adult', '지우',    '1999-01-30'),
  (5,  'kr', 'adult', '도윤',    '1989-05-14'), (6,  'kr', 'adult', '수아',    '1997-09-03'), (7,  'kr', 'adult', '예준',    '1993-12-25'), (8,  'kr', 'adult', '하린',    '2001-04-18'),
  (9,  'jp', 'adult', 'さくら',  '1995-02-11'), (10, 'jp', 'adult', 'ゆうと',  '1992-06-06'), (11, 'jp', 'adult', 'はると',  '1998-10-19'), (12, 'jp', 'adult', 'あおい',  '1990-08-27'),
  (13, 'jp', 'adult', 'ひなた',  '2000-12-01'), (14, 'jp', 'adult', 'りく',    '1987-03-15'), (15, 'jp', 'adult', 'めい',    '1996-05-23'), (16, 'jp', 'adult', 'そうた',  '1994-09-09'),
  (17, 'kr', 'minor', '새싹일',  '2012-04-10'), (18, 'kr', 'minor', '새싹이',  '2011-08-22'), (19, 'kr', 'minor', '새싹삼',  '2012-12-05'), (20, 'kr', 'minor', '새싹사',  '2010-02-17'),
  (21, 'jp', 'minor', 'わかば一', '2012-06-14'), (22, 'jp', 'minor', 'わかば二', '2011-10-03'), (23, 'jp', 'minor', 'わかば三', '2012-01-28'), (24, 'jp', 'minor', 'わかば四', '2010-07-12');

insert into auth.users (id, aud, role, email, email_confirmed_at)
select ('00000000-0000-4000-8000-' || lpad(idx::text, 12, '0'))::uuid, 'authenticated', 'authenticated', 'demo' || idx || '@naru.invalid', now() from _seed_people;

insert into public.profiles (id, nickname, country, native_language, learning_language, level, interests, can_teach, ui_language, is_demo)
select ('00000000-0000-4000-8000-' || lpad(idx::text, 12, '0'))::uuid, nickname, country,
       case country when 'kr' then 'ko' else 'ja' end, case country when 'kr' then 'ja' else 'ko' end,
       (array['beginner', 'elementary_intermediate', 'intermediate_plus'])[1 + idx % 3],
       (array['{anime,game}', '{cafe,travel}', '{food,fashion}', '{school,shopping}'])[1 + idx % 4]::text[],
       array[case country when 'kr' then 'ko' else 'ja' end], case country when 'kr' then 'ko' else 'ja' end, true
from _seed_people;

insert into public.private_profiles (user_id, birth_date, gender, cohort)
select ('00000000-0000-4000-8000-' || lpad(idx::text, 12, '0'))::uuid, birth, 'undisclosed', cohort from _seed_people;

-- 테스트 관리자 1명 (로컬 개발용, 비밀번호 없음: 로컬에서는 SQL로 JWT sub를 지정해 사용)
insert into auth.users (id, aud, role, email, email_confirmed_at) values ('00000000-0000-4000-8000-0000000000ad', 'authenticated', 'authenticated', 'staff@naru.invalid', now());
insert into public.profiles (id, nickname, country, native_language, learning_language, level, ui_language, is_demo) values ('00000000-0000-4000-8000-0000000000ad', 'naru_staff', 'kr', 'ko', 'ja', 'intermediate_plus', 'ko', false);
insert into public.private_profiles (user_id, birth_date, gender, cohort) values ('00000000-0000-4000-8000-0000000000ad', '1990-01-01', 'undisclosed', 'adult');
insert into public.user_roles (user_id, role) values ('00000000-0000-4000-8000-0000000000ad', 'admin');

-- ── 약관 초안 버전 1 (법률 검토 전 초안: legal/ 참조) ─────
insert into public.legal_documents (kind, version, lang, body_md)
select k, 1, l, '# ' || k || E'\n\n초안(법률 검토 전) · ドラフト(法務確認前)'
from unnest(array['terms', 'privacy', 'overseas_transfer', 'age14', 'voice', 'marketing']) k, unnest(array['ko', 'ja']) l;

-- ── 오늘의 한 문장: 오늘부터 30일(한 · 일). 시드는 10문장을 순환한다 ─────
create temporary table _seed_sentences (lang text, n int, text text, mko text, mja text, note text);
insert into _seed_sentences values
  ('ko', 1, '안녕하세요, 만나서 반가워요.', '처음 만났을 때 하는 인사예요.', 'はじめまして、会えて嬉しいです。', '「반가워요」は会えて嬉しいときの定番表現です。'),
  ('ko', 2, '오늘 날씨가 정말 좋네요.', '날씨를 칭찬하는 말이에요.', '今日は本当にいい天気ですね。', '「-네요」は感嘆を表します。'),
  ('ko', 3, '이거 얼마예요?', '물건의 값을 물어요.', 'これはいくらですか？', '買い物で最もよく使う質問です。'),
  ('ko', 4, '천천히 말해 주세요.', '말을 느리게 해 달라고 부탁해요.', 'ゆっくり話してください。', '「-아/어 주세요」は依頼の形です。'),
  ('ko', 5, '잘 부탁드립니다.', '처음 만나거나 일을 맡길 때 써요.', 'よろしくお願いします。', '丁寧な「ㅂ니다」体です。'),
  ('ko', 6, '배고파요, 같이 밥 먹을래요?', '같이 식사하자고 권해요.', 'お腹すきました、一緒にごはん食べませんか？', '「-을래요?」は軽い誘いです。'),
  ('ko', 7, '한국어 공부가 재미있어요.', '공부가 즐겁다는 뜻이에요.', '韓国語の勉強が楽しいです。', '「재미있다」は面白い・楽しい。'),
  ('ko', 8, '주말에 뭐 할 거예요?', '주말 계획을 물어요.', '週末は何をする予定ですか？', '「-을 거예요」は予定・未来。'),
  ('ko', 9, '정말 고마워요.', '감사를 전해요.', '本当にありがとうございます。', '「정말」は「本当に」。'),
  ('ko', 10, '내일 또 만나요!', '헤어질 때 하는 인사예요.', 'また明日会いましょう！', '「또」は「また」。'),
  ('ja', 1, 'はじめまして、よろしくお願いします。', '처음 뵙겠습니다, 잘 부탁드립니다.', '初めて会ったときのあいさつです。', '「はじめまして」는 처음 만났을 때만 써요.'),
  ('ja', 2, '今日はいい天気ですね。', '오늘은 날씨가 좋네요.', '天気をほめる言葉です。', '「ね」는 동의를 구하는 말이에요.'),
  ('ja', 3, 'これはいくらですか？', '이거 얼마예요?', '物の値段をたずねます。', '쇼핑에서 가장 많이 쓰는 질문이에요.'),
  ('ja', 4, 'もう一度言ってください。', '한 번 더 말해 주세요.', '相手にもう一度言ってほしいときに使います。', '「〜てください」는 부탁의 형태예요.'),
  ('ja', 5, 'お腹がすきました。', '배고파요.', '食べたい気持ちを伝えます。', '「すく」는 비다라는 뜻이에요.'),
  ('ja', 6, '週末は何をしますか？', '주말에 뭐 해요?', '週末の予定をたずねます。', '「は」는 화제를 나타내요.'),
  ('ja', 7, '日本語の勉強が楽しいです。', '일본어 공부가 즐거워요.', '勉強が好きだという意味です。', '「楽しい」는 즐겁다.'),
  ('ja', 8, '駅はどこですか？', '역이 어디예요?', '駅の場所をたずねます。', '「どこ」는 어디.'),
  ('ja', 9, '本当にありがとうございます。', '정말 감사합니다.', '感謝の気持ちを伝えます。', '「本当に」는 정말로.'),
  ('ja', 10, 'また明日会いましょう！', '내일 또 만나요!', '別れるときのあいさつです。', '「〜ましょう」는 권유.');
insert into public.daily_sentences (date, language, text, meaning_ko, meaning_ja, usage_note)
select public.naru_kst_today() + d, s.lang, s.text, s.mko, s.mja, s.note
from generate_series(0, 29) d join _seed_sentences s on s.n = 1 + d % 10;

-- ── 상황 미션 30개 (카테고리 10종 × 3) · 표현 선택 3개 · 연령대별 원어민 답변 + AI 예시 ─────
create temporary table _seed_missions (n int, cat text, lang text, adult boolean, sit_ko text, sit_ja text, natural_t text, stiff_t text, awkward_t text, casual_t text);
insert into _seed_missions values
  (1, 'anime', 'ko', false, '좋아하는 애니를 친구에게 추천할 때', '好きなアニメを友達に勧めるとき', '이거 진짜 재밌어, 꼭 봐!', '이 작품은 매우 흥미로우니 시청하시기 바랍니다.', '이거 재미있다는 것이다 보세요.', '이거 완전 꿀잼이야, 봐봐!'),
  (2, 'anime', 'ko', false, '굿즈 가게에서 한정판이 있는지 물을 때', 'グッズ店で限定品があるか尋ねるとき', '혹시 한정판 있어요?', '한정판 상품의 재고 유무를 문의드립니다.', '한정판은 있습니까 없습니까요?', '한정판 아직 남아 있어요?'),
  (3, 'anime', 'ja', false, '좋아하는 만화 신간이 나온 걸 알릴 때', '好きな漫画の新刊が出たことを伝えるとき', '新刊出たよ、もう読んだ？', '新刊が発売されたことをお知らせいたします。', '新刊が出ることがあります読みましたか。', '新刊出てた！読んだ？'),
  (4, 'cafe', 'ko', false, '카페에서 아이스 아메리카노를 주문할 때', 'カフェでアイスアメリカーノを注文するとき', '아이스 아메리카노 한 잔 주세요.', '아이스 아메리카노를 한 잔 요청합니다.', '아이스 아메리카노가 하나 있고 싶어요.', '아아 한 잔만 주세요.'),
  (5, 'cafe', 'ja', false, '카페에서 자리가 있는지 물을 때', 'カフェで席が空いているか聞くとき', '席、空いてますか？', '空席の有無を確認させていただけますか。', '席は空いていますかどうか。', '空いてる席ありますか？'),
  (6, 'cafe', 'ko', false, '카페에서 포인트 적립을 부탁할 때', 'カフェでポイントをつけてもらうとき', '적립해 주세요.', '포인트 적립을 부탁드립니다.', '포인트를 쌓아 주는 것을 원해요.', '적립도 되나요?'),
  (7, 'travel', 'ja', false, '역에서 출구를 물을 때', '駅で出口を尋ねるとき', '3番出口はどこですか？', '三番出口の所在を教えていただけますでしょうか。', '三番出口はどこにありますかですか。', '3番出口どっち？'),
  (8, 'travel', 'ko', false, '길을 잃어 도움을 청할 때', '道に迷って助けを求めるとき', '길을 잃었는데 도와주실 수 있어요?', '길을 잃었으므로 도움을 요청합니다.', '길이 없어졌어요 도와요.', '길 잃었어요, 좀 도와주세요!'),
  (9, 'travel', 'ja', false, '호텔에서 체크인할 때', 'ホテルでチェックインするとき', 'チェックインお願いします。', '宿泊の手続きをお願い申し上げます。', 'チェックインをしたいです私は。', 'チェックインしたいんですけど。'),
  (10, 'game', 'ko', false, '게임에서 같이 하자고 제안할 때', 'ゲームで一緒にやろうと誘うとき', '같이 한 판 할래?', '함께 게임을 진행하시겠습니까?', '같이 게임을 하는 것이 어떻습니까요?', '한 판 같이 하자!'),
  (11, 'game', 'ja', false, '게임에서 이겼을 때 기쁨을 표현할 때', 'ゲームで勝ったとき喜びを伝えるとき', 'やった、勝った！', '勝利いたしました。嬉しい限りです。', '勝つしました嬉しいです。', 'よっしゃ、勝ったー！'),
  (12, 'game', 'ko', false, '게임에서 실수를 사과할 때', 'ゲームでミスを謝るとき', '미안, 내가 실수했어.', '실수를 범하여 죄송합니다.', '미안해요 실수가 나였어요.', '미안미안, 내 실수!'),
  (13, 'fashion', 'ja', false, '옷 사이즈를 물을 때', '服のサイズを聞くとき', 'これのMサイズはありますか？', 'こちらのMサイズの在庫はございますか。', 'これはMのサイズがあるですか。', 'Mサイズある？'),
  (14, 'fashion', 'ko', false, '옷이 잘 어울린다고 칭찬할 때', '服が似合うとほめるとき', '이 옷 너한테 정말 잘 어울려!', '이 의복이 귀하에게 매우 적합합니다.', '이 옷은 너에게 어울리는 것이에요.', '그 옷 완전 잘 어울려!'),
  (15, 'fashion', 'ja', false, '입어 보고 싶을 때', '試着したいとき', '試着してもいいですか？', '試着を希望いたします。', '着てみるをしてもいいですか。', 'ちょっと着てみてもいい？'),
  (16, 'food', 'ko', false, '식당에서 추천 메뉴를 물을 때', '食堂でおすすめを聞くとき', '여기 뭐가 제일 맛있어요?', '이 식당의 대표 메뉴를 추천해 주십시오.', '여기는 무엇이 맛있는가요?', '여기 추천 메뉴가 뭐예요?'),
  (17, 'food', 'ja', false, '맵기를 조절하고 싶을 때', '辛さを調整してほしいとき', '辛さ控えめにしてください。', '辛味を抑えていただくようお願いします。', '辛いが少ないにしてください。', '辛くしないでほしいです。'),
  (18, 'food', 'ko', false, '맛있게 먹었다고 인사할 때', 'おいしく食べたと伝えるとき', '잘 먹었습니다! 정말 맛있었어요.', '식사를 마쳤으며 매우 훌륭했습니다.', '먹었습니다 맛이 있었어요 매우.', '잘 먹었어요, 완전 맛있었어!'),
  (19, 'school', 'ja', false, '선생님께 질문하고 싶을 때', '先生に質問したいとき', 'すみません、質問してもいいですか？', '質問をさせていただきたく存じます。', '質問があるをしてもいいですか。', 'ちょっと質問いいですか？'),
  (20, 'school', 'ko', false, '숙제를 깜빡했다고 말할 때', '宿題を忘れたと言うとき', '죄송해요, 숙제를 깜빡했어요.', '과제 제출을 망각하였습니다.', '숙제가 잊어졌어요 저는.', '헉, 숙제 깜빡했다!'),
  (21, 'school', 'ja', false, '친구에게 노트를 빌릴 때', '友達にノートを借りたいとき', 'ノート貸してもらえる？', 'ノートをお借りできますでしょうか。', 'ノートを借りるをあげますか。', 'ノート貸して！'),
  (22, 'work', 'ko', true, '회의에 늦을 것 같다고 알릴 때', '会議に遅れそうだと伝えるとき', '회의에 조금 늦을 것 같아요.', '회의 참석이 지연될 예정입니다.', '회의에 늦는 것이에요 아마도요.', '5분 정도 늦을 것 같아요.'),
  (23, 'work', 'ja', true, '선배에게 일을 도와 달라고 할 때', '先輩に仕事を手伝ってもらいたいとき', '少しお手伝いいただけますか？', '業務の補助をお願い申し上げます。', '手伝うを私にしてください。', 'ちょっと手伝ってもらえますか？'),
  (24, 'work', 'ko', true, '퇴근 인사를 할 때', '退勤のあいさつをするとき', '먼저 들어가 보겠습니다. 수고하세요.', '퇴근하겠으니 고생하십시오.', '집에 가는 것이에요 안녕.', '먼저 가볼게요, 수고하세요!'),
  (25, 'love_friends', 'ja', false, '친구를 식사에 초대할 때', '友達を食事に誘うとき', '今度ごはん行かない？', '今度食事にご一緒しませんか。', 'ごはんを行くのはどうですか私と。', '今度ごはんでもどう？'),
  (26, 'love_friends', 'ko', true, '첫 데이트 후 또 만나자고 말할 때', '初デートの後また会おうと伝えるとき', '오늘 정말 즐거웠어요. 또 만나요.', '금일 즐거웠으며 재회를 희망합니다.', '오늘 재미있었어요 다시 있어요.', '오늘 너무 좋았어, 또 보자!'),
  (27, 'love_friends', 'ja', true, '좋아하는 사람에게 마음을 전할 때', '好きな人に気持ちを伝えるとき', '実は、ずっと好きでした。', '以前よりお慕い申し上げておりました。', '好きですあなたをずっとに。', '前からずっと好きだったんだ。'),
  (28, 'shopping', 'ko', false, '가격을 깎아 달라고 부탁할 때', '値引きをお願いするとき', '조금만 깎아 주실 수 있어요?', '가격 인하를 요청드립니다.', '값이 내려가는 것을 해 주세요.', '좀 싸게 안 될까요?'),
  (29, 'shopping', 'ja', false, '반품하고 싶을 때', '返品したいとき', '返品したいんですが…', '返品の手続きをお願い申し上げます。', '返すをしたいです。', 'これ、返品できますか？'),
  (30, 'shopping', 'ko', false, '영수증을 달라고 할 때', 'レシートをお願いするとき', '영수증 주세요.', '영수증 발급을 요청합니다.', '영수증이 있고 싶어요.', '영수증도 같이 주세요.');

create temporary table _seed_mission_ids (n int, id uuid);
with ins as (
  insert into public.missions (language, category, situation_ko, situation_ja, min_cohort, origin, cohort_scope)
  select lang, cat, sit_ko, sit_ja, case when adult then 'adult' else 'minor' end, 'curated', 'all' from _seed_missions order by n
  returning id, situation_ko)
insert into _seed_mission_ids select m.n, i.id from ins i join _seed_missions m on m.sit_ko = i.situation_ko;

insert into public.mission_choices (mission_id, text, naturalness, note_ko, note_ja)
select i.id, c.t, c.k, c.nk, c.nj from _seed_missions m join _seed_mission_ids i on i.n = m.n
cross join lateral (values
  (m.natural_t, 'natural', '자연스러운 표현이에요.', '自然な表現です。'),
  (m.stiff_t, 'stiff', '너무 딱딱해서 일상 대화에는 어색해요.', '硬すぎて日常会話では不自然です。'),
  (m.awkward_t, 'awkward', '문법이 어색해요.', '文法が不自然です。')) as c(t, k, nk, nj);

-- 원어민 답변: 같은 언어를 모국어로 하는 성인 데모 계정이 쓴다 (공통 · 20대) + AI 예시(항상 AI 표시)
insert into public.mission_answers (mission_id, author_id, source, age_group, text, note, ai_generated)
select i.id, ('00000000-0000-4000-8000-' || lpad((case m.lang when 'ko' then 1 + m.n % 8 else 9 + m.n % 8 end)::text, 12, '0'))::uuid, 'native', a.grp, a.t, null, false
from _seed_missions m join _seed_mission_ids i on i.n = m.n
cross join lateral (values ('common', m.natural_t), ('20s', m.casual_t)) as a(grp, t);
insert into public.mission_answers (mission_id, author_id, source, age_group, text, note, ai_generated)
select i.id, null, 'ai_example', 'common', m.natural_t, 'AI가 만든 예시입니다. / AIが作った例です。', true from _seed_missions m join _seed_mission_ids i on i.n = m.n;

-- ── 신조어 12개 (한 6 · 일 6) ────────────────────────────
insert into public.slang_terms (language, term, meaning, example, status, ai_generated) values
  ('ko', '갓생', '「神のような生活」: 計画的で充実した毎日を送ること', '요즘 갓생 사는 중이야.', 'native_verified', false),
  ('ko', '꿀잼', '「蜜のように面白い」: とても面白いこと', '이 드라마 완전 꿀잼이야.', 'native_verified', false),
  ('ko', '존맛', '「とても美味しい」を強めた言い方', '여기 떡볶이 존맛!', 'native_verified', false),
  ('ko', '킹받다', 'とても腹が立つ・イラッとする', '그 말 듣고 킹받았어.', 'checking', true),
  ('ko', '뇌절', '同じネタを繰り返しすぎてつまらなくなること', '그 농담은 이제 뇌절이야.', 'checking', true),
  ('ko', '아아', '「アイスアメリカーノ」の略', '아아 한 잔 주세요.', 'checking', true),
  ('ja', 'エモい', '감정이 북받치는 · 뭉클한 느낌', 'この曲、めっちゃエモい。', 'native_verified', false),
  ('ja', 'ぴえん', '울고 싶은 · 슬픈 기분을 귀엽게 표현', 'テスト落ちた、ぴえん。', 'native_verified', false),
  ('ja', '草', '웃기다는 뜻 (웃음 w가 풀처럼 보여서)', 'それ草。', 'native_verified', false),
  ('ja', '推し活', '좋아하는 아이돌 · 캐릭터를 응원하는 활동', '週末は推し活です。', 'checking', true),
  ('ja', 'ガチ', '진심 · 진짜', 'ガチで疲れた。', 'checking', true),
  ('ja', 'やばい', '대단하다 · 위험하다 · 큰일이다 (문맥에 따라 다름)', 'このラーメン、やばい！', 'checking', true);

-- ── AI 캐릭터 4명 (미성년용 안전 페르소나 변형 포함). AI는 사람처럼 보이지 않는다 ─────
insert into public.ai_characters (name, language, persona, cohort_variant, avatar) values
  ('하나', 'ko', '친근한 한국어 대화 연습 친구. 일상 주제로 대화하고 자연스러운 표현을 알려 준다. 항상 AI임을 밝힌다.', 'adult', null),
  ('하나(세이프)', 'ko', '학습 중심의 안전한 한국어 연습 친구. 학교 · 취미 주제만 다루고 개인정보 · 연락처 · 성적 · 폭력 주제는 정중히 거절한다.', 'minor', null),
  ('ユイ', 'ja', '気さくな日本語会話の練習相手。日常の話題で自然な表現を教える。常にAIであることを伝える。', 'adult', null),
  ('ユイ(セーフ)', 'ja', '学習中心の安全な日本語練習相手。学校・趣味の話題のみ。個人情報・連絡先・性的・暴力的な話題は丁寧に断る。', 'minor', null);
