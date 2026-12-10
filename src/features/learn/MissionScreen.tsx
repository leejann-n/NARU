import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ChevronDown, ChevronUp, Play } from 'lucide-react-native';
import { VOICE_CONSENT } from '@/core/constants';
import { useSession } from '@/features/auth/session';
import { useRecorder } from '@/features/daily/useRecorder';
import { useDemoGuard } from '@/features/demo/DemoGate';
import { setAudio, submitRecording } from '@/features/world/recordings';
import {
  aiExample, answersForBand, bandsPresent, choicesFor, collapseAi, isBookmarked, isDone, markSpoken, missionById, nativeAnswered, nativeAnswers,
  submitNativeAnswer, submitWritten, thankAnswer, toggleBookmark, type Choice,
} from '@/features/world/learn';
import { learnState } from '@/features/world/store';
import { useMe } from '@/features/world/useMe';
import { useAsync } from '@/lib/useAsync';
import type { AnswerBand } from '@/core/answers';
import type { TKey } from '@/i18n';
import { ReportSheet, type ReportTargetInput } from '@/features/safety/ReportSheet';
import { isHiddenFor } from '@/features/world/safety';
import { AiContent } from '@/ui/AiContent';
import { Badge } from '@/ui/Badge';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { Chip } from '@/ui/Chip';
import { EmptyState } from '@/ui/EmptyState';
import { PressableScale } from '@/ui/motion';
import { RecordButton } from '@/ui/RecordButton';
import { Screen, Section } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { TextField } from '@/ui/TextField';
import { useToast } from '@/ui/Toast';
import { useTheme } from '@/ui/theme';
import { radius, space } from '@/ui/tokens';

const LEVEL_KEY = { natural: 'mission.level.natural', stiff: 'mission.level.stiff', awkward: 'mission.level.awkward' } as const;
const NOTE_KEY = { natural: 'mission.note.natural', stiff: 'mission.note.stiff', awkward: 'mission.note.awkward' } as const;

/** L-03 ~ L-09 미션 상세: 표현 고르기 · 직접 쓰기 · 말로 답하기 · 원어민 답변 · AI 예시. ?native=1 이면 원어민으로 답하기. */
export function MissionScreen() {
  const { t, c, locale } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const guard = useDemoGuard();
  const { api, mode } = useSession();
  const me = useMe();
  const { id, native } = useLocalSearchParams<{ id: string; native?: string }>();
  const m = missionById(String(id));
  const [picked, setPicked] = useState<Choice | null>(null);
  const [openWrite, setOpenWrite] = useState(false);
  const [openSpeak, setOpenSpeak] = useState(false);
  const [text, setText] = useState('');
  const [band, setBand] = useState<AnswerBand | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [report, setReport] = useState<ReportTargetInput | null>(null);
  const rec = useRecorder();
  const consents = useAsync(async () => (await api.listConsents()).some((x) => x.kind === VOICE_CONSENT && x.withdrawn_at === null), [me.uid, mode]);

  if (!m) return <Screen testID="screen-mission" onBack={() => router.back()}><EmptyState title={t('mission.notFound')} /></Screen>;
  const user = mode === 'user' && me.ready && !!me.profile;
  const profile = me.profile;
  const cohort = profile?.cohort ?? 'minor';
  const isNativeMode = native === '1';
  const lang = isNativeMode ? (profile?.native_language ?? 'ko') : (profile?.learning_language ?? 'ja');
  const situation = locale === 'ja' ? m.situation_ja : m.situation_ko;
  void me.rev;

  const answers = nativeAnswers(m, lang, cohort);
  const myBand: AnswerBand = profile?.age_band ?? (cohort === 'minor' ? 'teens' : '20s');
  const bands = bandsPresent(answers);
  const activeBand: AnswerBand = band ?? (cohort === 'minor' ? 'teens' : bands.includes(myBand) ? myBand : (bands[0] ?? 'common'));
  const shown = answersForBand(answers, activeBand).filter((a) => !isHiddenFor(me.uid, 'answer', a.id, me.rev));
  const aiCollapsed = collapseAi(answers.length) && !aiOpen;
  const done = user && isDone(me.uid, m.id);
  const hasVoice = consents.data === true;

  return (
    <Screen testID="screen-mission" onBack={() => router.back()}>
      <Text variant="title1" lang={lang} testID="mission-title">{situation}</Text>

      {isNativeMode ? (
        <Section title={t('mission.nativeTitle')}>
          <TextField testID="native-input" label={t('mission.nativeTitle')} placeholder={t('mission.nativePh')} value={text} onChangeText={setText} multiline />
          {user && nativeAnswered(me.uid, m.id) ? <Text testID="native-done" variant="callout" color="successText">{t('mission.nativeDone')}</Text> : null}
          <Button
            testID="native-send"
            label={t('mission.nativeSend')}
            disabled={!text.trim()}
            onPress={() => guard('answer', () => {
              submitNativeAnswer(me.uid, m.id, text);
              setText('');
              toast.show(t('mission.nativeDone'), 'success');
            })}
          />
        </Section>
      ) : (
        <>
          <Section title={t('mission.choose')}>
            {choicesFor(m, lang).map((ch) => (
              <PressableScale
                key={ch.id}
                testID={`choice-${ch.id}`}
                accessibilityRole="button"
                accessibilityLabel={ch.text}
                onPress={() => setPicked(ch)}
                style={[styles.pill, { borderColor: picked?.id === ch.id ? c.ink : c.lineStrong, backgroundColor: picked?.id === ch.id ? c.surfaceSunken : c.surface }]}
              >
                <Text variant="callout" lang={lang}>{ch.text}</Text>
              </PressableScale>
            ))}
            {picked ? (
              <Card testID="choice-result">
                <Badge kind="level" label={t(LEVEL_KEY[picked.level])} />
                <Text variant="body" testID={`level-${picked.level}`}>{t(NOTE_KEY[picked.level])}</Text>
                {picked.level === 'natural' ? <Text variant="caption" color="inkMuted">{locale === 'ja' ? m.pack[lang].tip.ja : m.pack[lang].tip.ko}</Text> : null}
              </Card>
            ) : null}
          </Section>

          <Section>
            <PressableScale testID="toggle-write" accessibilityRole="button" accessibilityLabel={t('mission.write')} onPress={() => setOpenWrite((v) => !v)} style={styles.toggle}>
              <Text variant="callout" weight={700}>{t('mission.write')}</Text>
              {openWrite ? <ChevronUp size={18} color={c.ink} /> : <ChevronDown size={18} color={c.ink} />}
            </PressableScale>
            {openWrite ? (
              <View style={styles.stack}>
                <TextField testID="write-input" label={t('mission.write')} placeholder={t('mission.writePh')} value={text} onChangeText={setText} multiline />
                <Button
                  testID="write-submit"
                  label={t('mission.submit')}
                  disabled={!text.trim()}
                  onPress={() => guard('answer', () => {
                    submitWritten(me.uid, m.id, text);
                    toast.show(t('mission.written'), 'success');
                    setText('');
                  })}
                />
              </View>
            ) : null}

            <PressableScale testID="toggle-speak" accessibilityRole="button" accessibilityLabel={t('mission.speak')} onPress={() => setOpenSpeak((v) => !v)} style={styles.toggle}>
              <Text variant="callout" weight={700}>{t('mission.speak')}</Text>
              {openSpeak ? <ChevronUp size={18} color={c.ink} /> : <ChevronDown size={18} color={c.ink} />}
            </PressableScale>
            {openSpeak ? (
              <View style={styles.stack}>
                {user && !hasVoice ? (
                  <Card testID="speak-consent">
                    <Text variant="body" color="inkMuted">{t('voice.l1')}</Text>
                    <Button
                      testID="speak-agree"
                      label={t('voice.agree')}
                      onPress={() => guard('record', async () => {
                        const v = await api.currentLegalVersions();
                        await api.recordConsent(VOICE_CONSENT, v[VOICE_CONSENT] ?? 1);
                        consents.reload();
                      })}
                    />
                  </Card>
                ) : rec.phase !== 'recorded' ? (
                  <View style={styles.center}>
                    <RecordButton testID="speak-record" recording={rec.phase === 'recording'} remaining={rec.left / 30} remainingSeconds={rec.left} level={0.4} onPress={() => guard('record', () => (rec.phase === 'recording' ? void rec.finish() : void rec.begin()))} />
                    {rec.problem ? <Text variant="callout" color="dangerText" align="center">{rec.problem === 'short' ? t('daily.tooShort') : rec.problem === 'denied' ? t('daily.micDenied') : t('daily.micUnavailable')}</Text> : null}
                  </View>
                ) : (
                  <View style={styles.actions}>
                    <PressableScale testID="speak-play" accessibilityRole="button" accessibilityLabel={t('daily.playMine')} onPress={rec.togglePlay} style={[styles.play, styles.eq, { backgroundColor: c.surfaceSunken, borderColor: c.lineStrong }]}>
                      <Play size={16} color={c.ink} fill={c.ink} />
                      <Text variant="callout">{t('audio.play')}</Text>
                    </PressableScale>
                    <Button testID="speak-again" variant="ghost" style={styles.eq} label={t('daily.rerecord')} onPress={rec.reset} />
                    <Button
                      testID="speak-submit"
                      style={styles.eq}
                      label={t('daily.submit')}
                      onPress={() => guard('record', () => {
                        if (!rec.take || !profile) return;
                        const r = submitRecording(me.uid, cohort, { sentence: m.pack[lang].natural, language: lang, visibility: 'evaluators_only', seconds: rec.take.seconds, source: 'mission' });
                        setAudio(r.id, rec.take.uri);
                        markSpoken(me.uid, m.id);
                        rec.reset();
                        toast.show(t('mission.spoken'), 'success');
                        router.push('/daily/results');
                      })}
                    />
                  </View>
                )}
              </View>
            ) : null}
            {done ? <Text testID="mission-done" variant="callout" color="successText">{t('mission.done')}</Text> : null}
            {user && learnState(me.uid).written[m.id] ? <Text variant="caption" color="inkMuted">{`${t('mission.writtenMine')}: ${learnState(me.uid).written[m.id]}`}</Text> : null}
          </Section>
        </>
      )}

      <Section title={t('mission.answers')}>
        <View style={styles.chips}>
          {bands.filter((b) => (cohort === 'minor' ? b === 'teens' || b === 'common' : b !== 'teens')).map((b) => (
            <Chip key={b} testID={`band-${b}`} label={t(`mission.band.${b}` as TKey)} selected={activeBand === b} onPress={() => setBand(b)} />
          ))}
        </View>
        {shown.map((a) => {
          const key = a.id;
          return (
            <Card key={a.id} testID="answer-card">
              <View style={styles.row}>
                <Badge kind="flag" label={a.person.country === 'kr' ? 'KR' : 'JP'} />
                <Text variant="callout" weight={700}>{a.person.nickname}</Text>
                <Badge kind="level" label={t(`mission.band.${a.band}` as TKey)} />
                <Badge kind="demo" label={t('badge.demo')} />
              </View>
              <Text variant="body" lang={lang}>{a.text}</Text>
              <Text variant="caption" color="inkMuted">{locale === 'ja' ? a.note.ja : a.note.ko}</Text>
              <View style={styles.actions}>
                <Button testID="answer-bookmark" variant="ghost" style={styles.act} label={user && isBookmarked(me.uid, key) ? t('mission.bookmarked') : t('mission.bookmark')} onPress={() => guard('save', () => toggleBookmark(me.uid, key))} />
                <Button testID="answer-thank" variant="ghost" style={styles.act} label={user && learnState(me.uid).thanked.includes(a.id) ? t('mission.thanked') : t('mission.thank')} disabled={user && learnState(me.uid).thanked.includes(a.id)} onPress={() => guard('thank', () => thankAnswer(me.uid, a.id))} />
                <Button testID="answer-report" variant="ghost" style={styles.act} label={t('mission.report')} onPress={() => guard('report', () => setReport({ targetType: 'answer', targetId: a.id, targetUserId: a.person.id, targetName: a.person.nickname, snapshot: a.text }))} />
              </View>
            </Card>
          );
        })}
        <Text variant="caption" color="inkMuted">{t('mission.authorHidden')}</Text>
        {aiCollapsed ? (
          <Button testID="ai-toggle" variant="ghost" icon={ChevronDown} label={t('mission.aiShow')} onPress={() => setAiOpen(true)} />
        ) : (
          <Card testID="ai-example">
            <AiContent value={aiExample(m, lang)} />
            {collapseAi(answers.length) ? <Button testID="ai-toggle" variant="ghost" label={t('mission.aiHide')} onPress={() => setAiOpen(false)} /> : null}
          </Card>
        )}
      </Section>
      <ReportSheet target={report} onClose={() => setReport(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  act: { flex: 1, paddingHorizontal: space[2], minHeight: 44 },
  eq: { flex: 1, minHeight: 44, paddingHorizontal: space[2] },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  stack: { gap: space[3] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[2], flexWrap: 'wrap' },
  center: { alignItems: 'center', gap: space[3] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  pill: { minHeight: 52, borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: space[5], justifyContent: 'center' },
  toggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 },
  play: { flexDirection: 'row', alignItems: 'center', gap: space[2], minHeight: 44, paddingHorizontal: space[4], borderRadius: radius.pill, borderWidth: 1 },
});
