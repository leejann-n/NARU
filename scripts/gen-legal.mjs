// legal/*.md 초안 → (1) supabase/seed-legal.sql (legal_documents v1) (2) src/features/consent/legalDocs.ts (mock · 오프라인용).
// 약관을 고치면 `npm run legal:gen` 후 커밋한다. 다른 종류(국외 이전 · 만 14세 · 음성 · 마케팅)는 아래 요약문.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(join(root, 'legal', f), 'utf8').replace(/\r\n/g, '\n').trim();
const DRAFT_KO = '> **초안 — 법률 검토 전.**';
const DRAFT_JA = '> **ドラフト — 法務確認前。**';

const docs = [];
const add = (kind, lang, body) => docs.push({ kind, version: 1, lang, body });
for (const lang of ['ko', 'ja']) {
  add('terms', lang, read(`terms.${lang}.md`));
  add('privacy', lang, read(`privacy.${lang}.md`));
}
const short = {
  overseas_transfer: {
    ko: `# 개인정보 국외 이전 동의\n\n${DRAFT_KO}\n\n- **받는 자·국가**: Supabase(서버·데이터베이스, 리전은 출시 전 확정), Anthropic(AI 기능, 미국)\n- **항목**: 서버에 저장되는 서비스 이용 정보. AI에는 **텍스트만** 보내며 **음성은 보내지 않습니다.**\n- **목적**: 서비스 제공과 AI 기능\n- **보유 기간**: 탈퇴 시 삭제(AI 처리 텍스트는 서비스 제공 후 보관하지 않는 설정)\n- 동의하지 않으면 서비스를 이용할 수 없습니다.`,
    ja: `# 個人情報の国外移転への同意\n\n${DRAFT_JA}\n\n- **受け取る者・国**: Supabase(サーバー・データベース、リージョンは公開前に確定)、Anthropic(AI機能、米国)\n- **項目**: サーバーに保存されるサービス利用情報。AIには**テキストのみ**を送り、**音声は送りません。**\n- **目的**: サービス提供とAI機能\n- **保有期間**: 退会時に削除(AI処理のテキストはサービス提供後に保管しない設定)\n- 同意しない場合、サービスをご利用いただけません。`,
  },
  age14: {
    ko: `# 만 14세 이상 확인\n\n${DRAFT_KO}\n\n저는 만 14세 이상입니다. 만 14세 미만은 NARU에 가입할 수 없습니다.`,
    ja: `# 14歳以上の確認\n\n${DRAFT_JA}\n\n私は14歳以上です。14歳未満の方はNARUに登録できません。`,
  },
  voice: {
    ko: `# 음성 녹음 · 저장 · 공유 동의\n\n${DRAFT_KO}\n\n- **어디에 저장되나요?** 비공개 저장소에 저장돼요.\n- **누가 듣나요?** 녹음할 때마다 고른 공개 범위(기본: 평가자에게만) 안의 사람만 들어요.\n- **언제 삭제되나요?** 내가 지우거나 탈퇴하면 바로 삭제돼요.\n- **AI에 쓰이나요?** 아니요. 음성은 AI 학습 · 분석에 쓰지 않아요.`,
    ja: `# 音声の録音・保存・共有への同意\n\n${DRAFT_JA}\n\n- **どこに保存されますか?** 非公開ストレージに保存されます。\n- **誰が聞きますか?** 録音のたびに選んだ公開範囲(標準: 評価者のみ)の人だけが聞けます。\n- **いつ削除されますか?** 自分で削除するか退会すると、すぐに削除されます。\n- **AIに使われますか?** いいえ。音声はAIの学習・分析には使いません。`,
  },
  marketing: {
    ko: `# 마케팅 정보 수신 동의 (선택)\n\n${DRAFT_KO}\n\n이벤트 · 혜택 · 새 기능 소식을 알림으로 받아요. 동의하지 않아도 서비스 이용에는 영향이 없고, 설정 > 개인정보에서 언제든 철회할 수 있어요.`,
    ja: `# マーケティング情報の受信への同意(任意)\n\n${DRAFT_JA}\n\nイベント・特典・新機能のお知らせを通知で受け取ります。同意しなくてもサービスの利用に影響はなく、設定 > プライバシーからいつでも撤回できます。`,
  },
};
for (const [kind, v] of Object.entries(short)) for (const lang of ['ko', 'ja']) add(kind, lang, v[lang]);

// SQL: 달러 인용. 본문에 $naru$ 가 들어 있으면 실패시킨다.
const q = (s) => {
  if (s.includes('$naru$')) throw new Error('본문에 $naru$ 금지');
  return `$naru$${s}$naru$`;
};
const sql = `-- 자동 생성: scripts/gen-legal.mjs (legal/*.md). 직접 고치지 않는다.\ninsert into public.legal_documents (kind, version, lang, body_md) values\n${docs.map((d) => `  ('${d.kind}', ${d.version}, '${d.lang}', ${q(d.body)})`).join(',\n')}\non conflict (kind, version, lang) do update set body_md = excluded.body_md;\n`;
writeFileSync(join(root, 'supabase', 'seed-legal.sql'), sql);

const ts = `// 자동 생성: scripts/gen-legal.mjs (legal/*.md). 직접 고치지 않는다. mock · 오프라인 표시용 — 실서버는 legal_documents 를 읽는다.\nexport interface LegalSeed {\n  kind: string;\n  version: number;\n  lang: 'ko' | 'ja';\n  body_md: string;\n}\nexport const LEGAL_DOCS: readonly LegalSeed[] = ${JSON.stringify(docs.map((d) => ({ kind: d.kind, version: d.version, lang: d.lang, body_md: d.body })), null, 2)};\n`;
writeFileSync(join(root, 'src', 'features', 'consent', 'legalDocs.ts'), ts);
console.log(`legal docs: ${docs.length}`);
