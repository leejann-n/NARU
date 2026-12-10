import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, ChevronDown, ChevronUp, Info } from 'lucide-react-native';
import { AI_DAILY_LIMIT } from '@/core/constants';
import { useDemoGuard } from '@/features/demo/DemoGate';
import { aiCharacter, aiCharactersFor, aiIntroSeen, aiLog, aiUsedToday, askNatives, markAiIntroSeen, savePhrase, sendAiMessage, type AiMessage } from '@/features/world/social';
import { asAi } from '@/ui/aiText';
import { AiBadge } from '@/ui/AiBadge';
import { AiContent } from '@/ui/AiContent';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { EmptyState } from '@/ui/EmptyState';
import { IconButton } from '@/ui/IconButton';
import { PressableScale } from '@/ui/motion';
import { Sheet } from '@/ui/Sheet';
import { Text } from '@/ui/Text';
import { useToast } from '@/ui/Toast';
import { useTheme } from '@/ui/theme';
import { radius, space } from '@/ui/tokens';
import { ChatInput } from './ChatInput';
import { ChatShell } from './ChatShell';
import { useExchangeMe } from './useExchangeMe';

/** X-07 AI 캐릭터와 연습: 헤더 배지 · 첫 안내 · 해석 보기(AI 번역) · 더 자연스럽게(AI 교정) · 원어민에게 물어보기 · 추가. */
export function AiChatScreen() {
  const { t, c, locale } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const guard = useDemoGuard();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { ready, rev, me } = useExchangeMe();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [tr, setTr] = useState<Record<string, boolean>>({});
  const [asked, setAsked] = useState<Record<string, boolean>>({});

  const ch = id ? aiCharacter(id) : undefined;
  const allowed = !!(me && ch && aiCharactersFor(me).some((x) => x.id === ch.id));
  const introNeeded = !!(me && ch && allowed && !aiIntroSeen(me.id, ch.id));
  useEffect(() => {
    if (me && ch && allowed) markAiIntroSeen(me.id, ch.id);
  }, [me, ch, allowed]);

  if (!ready || !me) return <View testID="screen-ai-chat" />;
  if (!ch || !allowed) return <EmptyState testID="ai-missing" title={t('chat.notFriend')} actionLabel={t('common.back')} onAction={() => router.back()} />;

  const log = aiLog(me.id, ch.id, rev);
  const used = aiUsedToday(me.id, rev);
  const limitReached = used >= AI_DAILY_LIMIT;
  const name = locale === 'ja' ? ch.name_ja : ch.name_ko;
  const langName = t(`ex.lang.${ch.language}` as 'ex.lang.ko');

  const send = () =>
    guard('ai_chat', async () => {
      if (!text.trim() || busy) return;
      const value = text;
      setText('');
      setBusy(true);
      const r = await sendAiMessage(me, ch.id, value);
      setBusy(false);
      if (!r.ok && r.reason === 'limit') toast.show(t('ai.limit'), 'info');
    });

  const addPhrase = (m: AiMessage) => guard('save', () => savePhrase(me.id, ch.id, m.id));
  // 질문에는 내가 쓴 문장만 올린다 — AI가 만든 교정문은 AI 표시 없이 게시되면 안 된다(AI1).
  const ask = (m: AiMessage, original: string) =>
    guard('answer', () => {
      const r = askNatives(me, original);
      if (r.ok) {
        setAsked({ ...asked, [m.id]: true });
        toast.show(t('ai.askedToast'), 'success');
      } else if (r.reason === 'contact_blocked') toast.show(t('chat.contactBlocked'), 'info');
    });

  const top = (
    <View style={styles.top}>
      <View style={styles.topRow}>
        <View style={[styles.avatar, { backgroundColor: c.surfaceSunken, borderColor: c.line }]}>
          <Text variant="title2">{Array.from(name)[0]}</Text>
        </View>
        <View style={styles.topText}>
          <View style={styles.nameRow}>
            <Text variant="title2" testID="ai-name">{name}</Text>
            <AiBadge kind="character" />
          </View>
          <Text variant="caption" color="inkMuted">{locale === 'ja' ? ch.role_ja : ch.role_ko}</Text>
        </View>
        <IconButton testID="ai-info" icon={Info} label={t('ai.info.title')} onPress={() => setInfo(true)} />
      </View>
      {introNeeded || log.length === 0 ? (
        <Card testID="ai-intro">
          <Text variant="caption">{t('ai.intro')}</Text>
        </Card>
      ) : null}
    </View>
  );

  return (
    <ChatShell
      testID="screen-ai-chat"
      onBack={() => router.back()}
      title={<Text variant="callout" color="inkMuted">{t('ex.ai.section')}</Text>}
      top={top}
      footer={
        <>
          <Text testID="ai-usage" variant="caption" color="inkMuted" align="right">{t('ai.usage', { used, limit: AI_DAILY_LIMIT })}</Text>
          {limitReached ? <Text testID="ai-limit" variant="caption" color="dangerText">{t('ai.limit')}</Text> : null}
          <ChatInput testIDPrefix="ai" value={text} onChange={setText} onSend={() => void send()} placeholder={t('ai.input', { lang: langName })} disabled={limitReached} busy={busy} />
        </>
      }
    >
      {log.length === 0 ? <Text variant="body" color="inkMuted" align="center">{t('ai.empty', { name })}</Text> : null}
      {log.map((m) =>
        m.role === 'user' ? (
          <View key={m.id} testID="ai-msg-user" style={[styles.bubble, styles.mine, { backgroundColor: c.primaryBg }]}>
            <Text variant="body" color="primaryFg">{m.text}</Text>
          </View>
        ) : (
          <View key={m.id} style={styles.aiBlock}>
            <View testID="ai-msg-ai" style={[styles.bubble, styles.theirs, { backgroundColor: c.surface, borderColor: c.line, borderWidth: 1 }]}>
              <AiContent value={asAi(m.text, 'character')} />
            </View>
            <PressableScale testID="ai-translate" accessibilityRole="button" accessibilityLabel={tr[m.id] ? t('ai.translateHide') : t('ai.translate')} haptic={false} onPress={() => setTr({ ...tr, [m.id]: !tr[m.id] })}>
              <Text variant="caption" color="inkMuted">{tr[m.id] ? t('ai.translateHide') : t('ai.translate')}</Text>
            </PressableScale>
            {tr[m.id] && m.translation ? <AiContent variant="caption" value={asAi(m.translation, 'translation')} /> : null}
            {m.correction ? (
              <View style={styles.corr}>
                <Pressable testID="ai-correction-toggle" accessibilityRole="button" accessibilityState={{ expanded: !!open[m.id] }} aria-expanded={!!open[m.id]} onPress={() => setOpen({ ...open, [m.id]: !open[m.id] })} style={styles.corrHead}>
                  <Text variant="caption" weight={700}>{t('ai.more')}</Text>
                  {open[m.id] ? <ChevronUp size={14} color={c.ink} /> : <ChevronDown size={14} color={c.ink} />}
                </Pressable>
                {open[m.id] ? (
                  <Card testID="ai-correction" style={styles.corrCard}>
                    <Text variant="micro" color="inkMuted">{t('ai.original')}</Text>
                    <Text variant="body" color="inkMuted" style={styles.strike}>{m.correction.original}</Text>
                    <Text variant="micro" color="inkMuted">{t('ai.better')}</Text>
                    {/* 배지는 카드당 하나: 대안과 설명을 한 AiContent로 묶는다 */}
                    <AiContent value={asAi(`${m.correction.better}
${locale === 'ja' ? m.correction.why_ja : m.correction.why_ko}`, 'correction')} />
                    <View style={styles.corrBtns}>
                      <Button testID="ai-ask" variant="secondary" label={asked[m.id] ? t('ai.asked') : t('ai.askNatives')} disabled={asked[m.id]} onPress={() => ask(m, m.correction!.original)} />
                      <Button testID="ai-add" variant="secondary" icon={m.correctionSaved ? Check : undefined} label={m.correctionSaved ? t('ai.added') : t('ai.addPhrase')} disabled={m.correctionSaved} onPress={() => addPhrase(m)} />
                    </View>
                  </Card>
                ) : null}
              </View>
            ) : null}
          </View>
        ),
      )}
      {busy ? <Text testID="ai-thinking" variant="caption" color="inkMuted">{t('ai.thinking')}…</Text> : null}
      <Sheet visible={info} onClose={() => setInfo(false)} title={t('ai.info.title')} testID="ai-info-sheet">
        <Text variant="body" color="inkMuted">{t('ai.info.body')}</Text>
        <Button variant="ghost" label={t('common.close')} fullWidth onPress={() => setInfo(false)} />
      </Sheet>
    </ChatShell>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: 20, gap: space[3], paddingBottom: space[2] },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  topText: { flex: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  avatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  bubble: { maxWidth: '86%', borderRadius: radius.card, paddingHorizontal: space[4], paddingVertical: space[3] },
  mine: { alignSelf: 'flex-end' },
  theirs: { alignSelf: 'flex-start' },
  aiBlock: { gap: space[2], alignItems: 'flex-start' },
  corr: { alignSelf: 'stretch', gap: space[2] },
  corrHead: { flexDirection: 'row', alignItems: 'center', gap: space[1], minHeight: 32 },
  corrCard: { gap: space[2] },
  corrBtns: { flexDirection: 'row', gap: space[2], flexWrap: 'wrap' },
  strike: { textDecorationLine: 'line-through' },
});
