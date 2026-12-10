import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Flag } from 'lucide-react-native';
import { TOKEN_REWARD_NATIVE_ANSWER } from '@/core/constants';
import { useDemoGuard } from '@/features/demo/DemoGate';
import { answerQuestion, isBlockedPair, questionById } from '@/features/world/social';
import { Badge } from '@/ui/Badge';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { EmptyState } from '@/ui/EmptyState';
import { Screen, Section } from '@/ui/Screen';
import { ReportSheet, type ReportTargetInput } from '@/features/safety/ReportSheet';
import { isHiddenFor } from '@/features/world/safety';
import { Text } from '@/ui/Text';
import { TextField } from '@/ui/TextField';
import { useToast } from '@/ui/Toast';
import { useTheme } from '@/ui/theme';
import { space } from '@/ui/tokens';
import { personById } from './people';
import { FLAG, useExchangeMe } from './useExchangeMe';

/** 원어민에게 물어보기(ask_natives)로 생긴 질문 미션: 같은 그룹에만 보인다(L4). 원어민이면 답할 수 있다. */
export function QuestionScreen() {
  const { t } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const guard = useDemoGuard();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { ready, rev, me } = useExchangeMe();
  const [text, setText] = useState('');
  const [report, setReport] = useState<ReportTargetInput | null>(null);

  if (!ready || !me) return <Screen testID="screen-question" onBack={() => router.back()} />;
  const q = id ? questionById(id, rev) : undefined;
  // 다른 그룹의 질문은 존재하지 않는 것처럼 보인다.
  if (!q || q.cohort !== me.cohort || isBlockedPair(me.id, q.ownerId)) return <Screen testID="screen-question" title={t('q.title')} onBack={() => router.back()}><EmptyState testID="q-missing" title={t('q.notFound')} /></Screen>;

  const own = q.ownerId === me.id;
  const canAnswer = !own && q.language === me.native;
  const alreadyAnswered = q.answers.some((a) => a.authorId === me.id);
  const submit = () =>
    guard('answer', () => {
      const r = answerQuestion(me, q.id, text);
      if (r === 'ok') {
        setText('');
        toast.show(t('q.sent', { n: TOKEN_REWARD_NATIVE_ANSWER }), 'success');
      } else if (r === 'contact_blocked') toast.show(t('chat.contactBlocked'), 'info');
    });

  return (
    <Screen testID="screen-question" title={t('q.title')} onBack={() => router.back()}>
      <Card large>
        <Text testID="q-text" variant="title2">{q.text}</Text>
      {!own ? <Button testID="q-report" variant="ghost" icon={Flag} label={t('report.button')} onPress={() => guard('report', () => setReport({ targetType: 'question', targetId: q.id, targetUserId: q.ownerId, targetName: personById(q.ownerId)?.nickname ?? '', snapshot: q.text }))} /> : null}
      </Card>
      <ReportSheet target={report} onClose={() => setReport(null)} />
      <Section title={t('q.answers')}>
        {q.answers.length === 0 ? <Text testID="q-waiting" variant="body" color="inkMuted">{t('q.waiting')}</Text> : null}
        <View testID="q-answers" style={styles.stack}>
          {q.answers.filter((a) => !isBlockedPair(me.id, a.authorId) && !isHiddenFor(me.id, 'answer', a.id, rev)).map((a) => {
            const p = personById(a.authorId);
            return (
              <Card key={a.id} testID="q-answer" style={styles.stack}>
                <View style={styles.who}>
                  <Text variant="callout">{p ? `${FLAG[p.country]} ${p.nickname}` : me.nickname}</Text>
                  {a.demo ? <Badge kind="demo" label={t('badge.demo')} /> : null}
                </View>
                <Text variant="body">{a.text}</Text>
                {a.authorId !== me.id ? <Button testID="q-answer-report" variant="ghost" icon={Flag} label={t('report.button')} onPress={() => guard('report', () => setReport({ targetType: 'answer', targetId: a.id, targetUserId: a.authorId, targetName: p?.nickname ?? '', snapshot: a.text }))} /> : null}
              </Card>
            );
          })}
        </View>
      </Section>
      {own ? <Text variant="caption" color="inkMuted">{t('q.own')}</Text> : null}
      {!own && !canAnswer ? <Text testID="q-not-native" variant="caption" color="inkMuted">{t('q.notNative', { lang: t(`ex.lang.${q.language}` as 'ex.lang.ko') })}</Text> : null}
      {canAnswer && !alreadyAnswered ? (
        <View style={styles.stack}>
          <TextField testID="q-input" label={t('q.write')} value={text} onChangeText={setText} multiline />
          <Button testID="q-send" label={t('q.send')} disabled={!text.trim()} onPress={submit} />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space[2] },
  who: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
});
