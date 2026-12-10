import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronDown, ChevronRight, ChevronUp, Info, Play, Volume2 } from 'lucide-react-native';
import { validateRecordingDuration } from '@/core/evaluation';
import { RECORDING_MAX_SECONDS, VOICE_CONSENT } from '@/core/constants';
import { useSession } from '@/features/auth/session';
import { useDemoGuard } from '@/features/demo/DemoGate';
import { playUri, requestMic, speak, startRecording, stopPlayback, stopRecording, stopSpeaking } from '@/lib/audio';
import { haptics } from '@/lib/haptics';
import { useAsync } from '@/lib/useAsync';
import { setAudio, submitRecording } from '@/features/world/recordings';
import { todaySentence, useMe } from '@/features/world/useMe';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { ErrorState } from '@/ui/ErrorState';
import { IconButton } from '@/ui/IconButton';
import { PressableScale } from '@/ui/motion';
import { RecordButton } from '@/ui/RecordButton';
import { Screen, Section } from '@/ui/Screen';
import { SegmentedTabs } from '@/ui/SegmentedTabs';
import { Sheet } from '@/ui/Sheet';
import { Skeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';
import { TopBar } from '@/ui/TopBar';
import { useToast } from '@/ui/Toast';
import { useTheme } from '@/ui/theme';
import { radius, space } from '@/ui/tokens';

type Phase = 'idle' | 'recording' | 'recorded';
type Vis = 'evaluators_only' | 'all_learners';

/** D-01 문장 · D-02 녹음 · D-03 공개 범위 + 평가 요청. 음성 동의 없이는 녹음 화면에 들어올 수 없다. */
export function DailyScreen() {
  const { t, c, locale } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const guard = useDemoGuard();
  const { api } = useSession();
  const me = useMe();
  const consents = useAsync(async () => ({ list: await api.listConsents(), versions: await api.currentLegalVersions() }), [me.uid]);

  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [left, setLeft] = useState(RECORDING_MAX_SECONDS);
  const [take, setTake] = useState<{ uri: string; seconds: number } | null>(null);
  const [problem, setProblem] = useState<'short' | 'denied' | 'unavailable' | null>(null);
  const [vis, setVis] = useState<Vis>('evaluators_only');
  const [info, setInfo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const t0 = useRef(0);

  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
      stopPlayback();
      stopSpeaking();
    },
    [],
  );

  if (consents.failed) return <Screen testID="screen-daily"><TopBar onBack={() => router.back()} /><ErrorState title={t('daily.error')} onRetry={consents.reload} /></Screen>;
  if (!me.ready || !me.profile || !consents.data) {
    return (
      <Screen testID="screen-daily">
        <TopBar onBack={() => router.back()} />
        <View style={styles.stack}><Skeleton height={120} /><Skeleton height={180} /></View>
      </Screen>
    );
  }

  const profile = me.profile;
  const sentence = todaySentence(profile.learning_language);
  const meaning = locale === 'ja' ? sentence.meaning_ja || sentence.meaning_ko : sentence.meaning_ko || sentence.meaning_ja;
  const usage = locale === 'ja' ? sentence.usage_ja || sentence.usage_ko : sentence.usage_ko || sentence.usage_ja;
  const hasVoice = consents.data.list.some((x) => x.kind === VOICE_CONSENT && x.withdrawn_at === null);

  const finish = async () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    const r = await stopRecording();
    const seconds = r?.seconds ?? 0;
    if (!r || !validateRecordingDuration(seconds).ok) {
      setProblem('short');
      setPhase('idle');
      return;
    }
    setTake(r);
    setPhase('recorded');
  };

  const stillConsented = async () => (await api.listConsents()).some((x) => x.kind === VOICE_CONSENT && x.withdrawn_at === null);

  const begin = async () => {
    setProblem(null);
    if (!(await stillConsented())) return consents.reload();
    const mic = await requestMic();
    if (mic !== 'ok') {
      setProblem(mic === 'denied' ? 'denied' : 'unavailable');
      return;
    }
    try {
      await startRecording();
    } catch {
      setProblem('unavailable');
      return;
    }
    stopSpeaking();
    setPhase('recording');
    setLeft(RECORDING_MAX_SECONDS);
    t0.current = Date.now();
    timer.current = setInterval(() => {
      const remain = Math.max(0, RECORDING_MAX_SECONDS - Math.floor((Date.now() - t0.current) / 1000));
      setLeft(remain);
      if (remain <= 0) void finish();   // 30초 자동 종료
    }, 250);
  };

  const submit = () => {
    if (!take) return;
    guard('record', async () => {
      setBusy(true);
      try {
        if (!(await stillConsented())) return void consents.reload();
        const rec = submitRecording(me.uid, profile.cohort ?? 'minor', { sentence: sentence.text, language: sentence.language, visibility: vis, seconds: take.seconds });
        setAudio(rec.id, take.uri);
        haptics.success();
        toast.show(t('daily.sent'), 'success');
        router.replace('/daily/results');
      } catch {
        toast.show(t('daily.error'));
      } finally {
        setBusy(false);
      }
    });
  };

  const footer = !hasVoice ? (
    <>
<Button
  testID="voice-agree"
  label={t('voice.agree')}
  fullWidth
  onPress={() =>
    guard('record', async () => {
      await api.recordConsent(VOICE_CONSENT, consents.data!.versions[VOICE_CONSENT] ?? 1);
      consents.reload();
    })
  }
/>
      <Button testID="voice-later" variant="ghost" label={t('voice.later')} fullWidth onPress={() => router.back()} />
    </>
  ) : phase === 'recorded' ? (
    <Button testID="record-submit" label={t('daily.submit')} fullWidth loading={busy} onPress={submit} />
  ) : undefined;

  return (
    <Screen testID="screen-daily" footer={footer}>
      <TopBar onBack={() => router.back()} right={
        <PressableScale testID="daily-results-link" accessibilityRole="button" accessibilityLabel={t('home.results')} onPress={() => router.push('/daily/results')} style={styles.link}>
          <Text variant="callout" color="inkMuted">{t('home.results')}</Text>
          <ChevronRight size={16} color={c.inkMuted} />
        </PressableScale>
      } />
      <Section title={t('daily.title')}>
        <Text variant="display" lang={sentence.language} testID="daily-sentence">{sentence.text}</Text>
        <PressableScale testID="daily-meaning-toggle" accessibilityRole="button" accessibilityLabel={t('daily.meaning')} onPress={() => setOpen((v) => !v)} style={styles.toggle}>
          <Text variant="callout" color="inkMuted">{t('daily.meaning')}</Text>
          {open ? <ChevronUp size={16} color={c.inkMuted} /> : <ChevronDown size={16} color={c.inkMuted} />}
        </PressableScale>
        {open ? (
          <Card testID="daily-meaning">
            <Text variant="body">{meaning}</Text>
            <Text variant="caption" color="inkMuted">{usage}</Text>
          </Card>
        ) : null}
          <Button testID="daily-example" variant="secondary" icon={Volume2} label={t('daily.example')} onPress={() => speak(sentence.text, sentence.language)} />
      </Section>

      {!hasVoice ? (
        <Card large testID="voice-consent" style={styles.consent}>
          <Text variant="title2" accessibilityRole="header">{t('voice.title')}</Text>
          {(['voice.l1', 'voice.l2', 'voice.l3', 'voice.l4'] as const).map((k) => (
            <Text key={k} variant="body" color="inkMuted">{`• ${t(k)}`}</Text>
          ))}
        </Card>
      ) : (
        <View style={styles.recorder}>
          {phase !== 'recorded' ? (
            <>
              <RecordButton testID="record-button" recording={phase === 'recording'} remaining={left / RECORDING_MAX_SECONDS} remainingSeconds={left} level={0.4} onPress={() => (phase === 'recording' ? void finish() : void begin())} />
              <Text variant="callout" color="inkMuted">{phase === 'recording' ? t('daily.recording') : t('daily.tapToRecord')}</Text>
              {problem ? (
                <Text testID="record-problem" variant="callout" color="dangerText" align="center">
                  {problem === 'short' ? t('daily.tooShort') : problem === 'denied' ? t('daily.micDenied') : t('daily.micUnavailable')}
                </Text>
              ) : null}
            </>
          ) : (
            <View style={[styles.stack, styles.full]}>
              <View style={styles.row}>
                <PressableScale
                  testID="record-play"
                  accessibilityRole="button"
                  accessibilityLabel={t('daily.playMine')}
                  onPress={() => {
                    if (playing) {
                      stopPlayback();
                      setPlaying(false);
                    } else if (take) {
                      setPlaying(true);
                      playUri(take.uri, () => setPlaying(false));
                    }
                  }}
                  style={[styles.play, { backgroundColor: c.surfaceSunken, borderColor: c.lineStrong }]}
                >
                  <Play size={16} color={c.ink} fill={c.ink} />
                  <Text variant="callout">{t('audio.play')}</Text>
                  <Text variant="caption" color="inkMuted">{`${(take?.seconds ?? 0).toFixed(1)}s`}</Text>
                </PressableScale>
                <Button testID="record-again" variant="ghost" label={t('daily.rerecord')} onPress={() => { stopPlayback(); setPlaying(false); setTake(null); setPhase('idle'); }} />
              </View>

            </View>
          )}
          <View style={[styles.stack, styles.full]}>
          <View style={styles.row}>
            <Text variant="callout" weight={700} style={styles.flex}>{t('daily.visibility')}</Text>
            <IconButton testID="vis-info" icon={Info} label={t('daily.visInfo')} onPress={() => setInfo(true)} />
          </View>
          <SegmentedTabs
            testID="vis-tabs"
            value={vis}
            onChange={setVis}
            options={[
              { value: 'evaluators_only', label: t('daily.vis.evaluators_only') },
              { value: 'all_learners', label: t('daily.vis.all_learners') },
            ]}
          />
          <Text variant="caption" color="inkMuted">{t('daily.demoNote')}</Text>
          </View>
        </View>
      )}

      <Sheet visible={info} onClose={() => setInfo(false)} title={t('daily.visInfo')} testID="vis-info-sheet">
        <Text variant="body">{t('daily.visInfo1')}</Text>
        <Text variant="body">{t('daily.visInfo2')}</Text>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space[4] },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  flex: { flex: 1 },
  full: { alignSelf: 'stretch' },
  consent: { gap: space[4] },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: space[1], alignSelf: 'flex-start' },
  recorder: { alignItems: 'center', gap: space[4], alignSelf: 'stretch', paddingTop: space[8] },
  link: { flexDirection: 'row', alignItems: 'center', gap: space[1], minHeight: 44 },
  play: { flexDirection: 'row', alignItems: 'center', gap: space[2], minHeight: 44, paddingHorizontal: space[4], borderRadius: radius.pill, borderWidth: 1 },
});
