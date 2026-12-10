import { useRouter } from 'expo-router';
import { asAi } from '@/ui/aiText';
import { AiContent } from '@/ui/AiContent';
import { Card } from '@/ui/Card';
import { EmptyState } from '@/ui/EmptyState';
import { ListRow } from '@/ui/ListRow';
import { Screen, Section } from '@/ui/Screen';
import { useTheme } from '@/ui/theme';
import { missionById, savedExpressions } from '@/features/world/learn';
import { useMe } from '@/features/world/useMe';

/** L-09 마이 > 저장한 표현: 북마크한 상황 표현 + 저장한 신조어. */
export default function Saved() {
  const { t, locale } = useTheme();
  const router = useRouter();
  const me = useMe();
  const lang = me.profile?.learning_language ?? 'ja';
  void me.rev;
  const s = me.ready ? savedExpressions(me.uid) : { missions: [], slang: [], phrases: [] };
  const empty = s.missions.length === 0 && s.slang.length === 0 && s.phrases.length === 0;
  return (
    <Screen testID="screen-saved" title={t('saved.title')} onBack={() => router.back()}>
      {empty ? <EmptyState testID="saved-empty" title={t('saved.empty')} body={t('saved.emptyBody')} /> : null}
      {s.missions.length ? (
        <Section title={t('saved.sectionMission')}>
          {s.missions.map(({ key, m }, i) => {
            const idx = Number(key.split(':').pop());
            const mm = missionById(m.id)!;
            const p = mm.pack[lang];
            const text = [p.natural, p.alt, p.stiff][idx] ?? p.natural;
            return <ListRow key={key} testID="saved-mission" title={text} subtitle={locale === 'ja' ? mm.situation_ja : mm.situation_ko} last={i === s.missions.length - 1} onPress={() => router.push({ pathname: '/mission/[id]', params: { id: mm.id } })} />;
          })}
        </Section>
      ) : null}
      {s.slang.length ? (
        <Section title={t('saved.sectionSlang')}>
          {s.slang.map((x, i) => (
            <ListRow key={x.id} testID="saved-slang" title={x.term} subtitle={locale === 'ja' ? x.meaning_ja : x.meaning_ko} last={i === s.slang.length - 1} />
          ))}
        </Section>
      ) : null}
      {s.phrases.length ? (
        <Section title={t('saved.sectionPhrase')}>
          {s.phrases.map((p) => (
            <Card key={p.id} testID="saved-phrase">
              <AiContent value={asAi(p.text, 'correction')} />
            </Card>
          ))}
        </Section>
      ) : null}
    </Screen>
  );
}
