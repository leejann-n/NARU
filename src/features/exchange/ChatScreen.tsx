import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MoreHorizontal } from 'lucide-react-native';
import { chatSafetyDecision } from '@/core/chatSafety';
import { useDemoGuard } from '@/features/demo/DemoGate';
import { isDemoTranslation, stripDemoTranslation } from '@/features/ai/provider';
import { ReportSheet, type ReportTargetInput } from '@/features/safety/ReportSheet';
import { isHiddenFor } from '@/features/world/safety';
import { blockUser, chatStateFor, messagesWith, sendMessage, translateMessage, type ChatMessage } from '@/features/world/social';
import { asAi } from '@/ui/aiText';
import { AiContent } from '@/ui/AiContent';
import { Badge } from '@/ui/Badge';
import { Button } from '@/ui/Button';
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
import { personById } from './people';
import { FLAG, useExchangeMe } from './useExchangeMe';

type Sheets = 'menu' | 'block' | 'warn' | { msg: ChatMessage } | null;

/** X-06 · X-09 친구 채팅: 텍스트만 · 해석 보기(AI 번역) · 보내기 전 연락처 검사 · ⋯ 신고/차단. */
export function ChatScreen() {
  const { t, c, locale } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const guard = useDemoGuard();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { ready, rev, me } = useExchangeMe();
  const [text, setText] = useState('');
  const [sheet, setSheet] = useState<Sheets>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const [report, setReport] = useState<ReportTargetInput | null>(null);

  const found = id ? personById(id) : undefined;
  if (!ready || !me) return <View testID="screen-chat" />;
  // 다른 그룹 사람은 존재하지 않는 것처럼(닉네임 · 국기도 보이지 않게)
  const person = found && found.cohort === me.cohort ? found : undefined;
  if (!person) return <EmptyState testID="chat-missing" title={t('chat.notFriend')} actionLabel={t('common.back')} onAction={() => router.back()} />;

  const state = chatStateFor(me, person.id, rev);
  const msgs = messagesWith(me.id, person.id, rev).filter((m) => !isHiddenFor(me.id, 'message', m.id, rev));
  const time = (iso: string) => new Date(iso).toLocaleTimeString(locale === 'ja' ? 'ja-JP' : 'ko-KR', { hour: '2-digit', minute: '2-digit' });

  const deliver = () => {
    const r = sendMessage(me, person.id, text);
    if (r.ok) {
      setText('');
      setError('');
    } else setError(r.reason === 'contact_blocked' ? t('chat.contactBlocked') : t('chat.error'));
  };
  const onSend = () =>
    guard('message', () => {
      if (!text.trim()) return;
      const d = chatSafetyDecision(text, me.cohort);
      if (d.action === 'block') return setError(t('chat.contactBlocked'));   // 미성년: 전송 차단
      if (d.action === 'warn') return setSheet('warn');                       // 성인: 경고 후 선택
      deliver();
    });

  const translate = async (m: ChatMessage) => {
    if (shown[m.id]) return setShown({ ...shown, [m.id]: false });
    setBusy(m.id);
    const r = await translateMessage(me, m.id);
    setBusy(null);
    if (r.ok) setShown({ ...shown, [m.id]: true });
    else toast.show(t('chat.translateLimit'), 'info');
  };

  const header = (
    <>
      <View style={[styles.avatar, { backgroundColor: c.surfaceSunken, borderColor: c.line }]}>
        <Text variant="callout">{Array.from(person.nickname)[0]}</Text>
      </View>
      <Text variant="callout">{FLAG[person.country]} {person.nickname}</Text>
      <Badge kind="demo" label={t('badge.demo')} />
    </>
  );

  return (
    <ChatShell
      testID="screen-chat"
      onBack={() => router.back()}
      title={header}
      right={<IconButton testID="chat-more" icon={MoreHorizontal} label={t('chat.more')} onPress={() => setSheet('menu')} />}
      footer={
        state === 'open' ? (
          <>
            {error ? <Text testID="chat-error" variant="caption" color="dangerText" accessibilityLiveRegion="polite">{error}</Text> : null}
            <ChatInput testIDPrefix="chat" value={text} onChange={(v) => { setText(v); setError(''); }} onSend={onSend} placeholder={t('chat.input')} />
            {me.cohort === 'minor' ? <Text variant="caption" color="inkMuted">{t('chat.minorNote')}</Text> : null}
          </>
        ) : (
          <Text testID="chat-readonly" variant="caption" color="inkMuted">{state === 'read_only' ? t('chat.readOnly') : t('chat.notFriend')}</Text>
        )
      }
    >
      <Text testID="chat-guide" variant="caption" color="inkMuted" align="center">{t('chat.guide')}</Text>
      {msgs.length === 0 ? <Text variant="body" color="inkMuted" align="center">{t('chat.empty')}</Text> : null}
      {msgs.map((m) => {
        const mine = m.from === me.id;
        return (
          <View key={m.id} testID={mine ? 'msg-mine' : 'msg-theirs'} style={[styles.msg, mine ? styles.mine : styles.theirs]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={m.body}
              onLongPress={() => setSheet({ msg: m })}
              delayLongPress={350}
              style={[styles.bubble, mine ? { backgroundColor: c.primaryBg } : { backgroundColor: c.surface, borderColor: c.line, borderWidth: 1 }]}
            >
              <Text variant="body" color={mine ? 'primaryFg' : 'ink'}>{m.body}</Text>
            </Pressable>
            <View style={styles.meta}>
              <Text variant="caption" color="inkMuted">{time(m.at)}</Text>
              <PressableScale testID="msg-translate" accessibilityRole="button" accessibilityLabel={shown[m.id] ? t('chat.translateHide') : t('chat.translate')} haptic={false} disabled={busy === m.id} onPress={() => void translate(m)}>
                <Text variant="caption" color="inkMuted">{busy === m.id ? t('chat.translating') : shown[m.id] ? t('chat.translateHide') : t('chat.translate')}</Text>
              </PressableScale>
            </View>
            {shown[m.id] && m.translation ? (
              <>
                <AiContent variant="caption" value={asAi(stripDemoTranslation(m.translation), 'translation')} style={mine ? styles.aiMine : undefined} />
                {isDemoTranslation(m.translation) ? <Text variant="micro" color="inkMuted">{t('chat.translateDemo')}</Text> : null}
              </>
            ) : null}
          </View>
        );
      })}

      <Sheet visible={sheet === 'menu'} onClose={() => setSheet(null)} title={person.nickname} testID="chat-menu">
        <Button testID="chat-report" variant="secondary" label={t('chat.report')} fullWidth onPress={() => guard('report', () => { setSheet(null); setReport({ targetType: 'user', targetId: person.id, targetUserId: person.id, targetName: person.nickname, snapshot: person.nickname }); })} />
        <Button testID="chat-block" variant="secondary" label={t('chat.block')} fullWidth onPress={() => guard('block', () => setSheet('block'))} />
        <Button variant="ghost" label={t('common.close')} fullWidth onPress={() => setSheet(null)} />
      </Sheet>
      <Sheet visible={sheet === 'block'} onClose={() => setSheet(null)} title={t('chat.block.title', { name: person.nickname })} testID="chat-block-sheet">
        <Text variant="body" color="inkMuted">{t('chat.block.body')}</Text>
        <Button
          testID="chat-block-ok"
          label={t('chat.block')}
          fullWidth
          onPress={() => {
            blockUser(me.id, person.id);
            setSheet(null);
            toast.show(t('chat.blocked'), 'info');
            router.back();
          }}
        />
        <Button variant="ghost" label={t('common.cancel')} fullWidth onPress={() => setSheet(null)} />
      </Sheet>
      <Sheet visible={sheet === 'warn'} onClose={() => setSheet(null)} title={t('chat.warn.title')} testID="chat-warn">
        <Text variant="body" color="inkMuted">{t('chat.warn.body')}</Text>
        <Button testID="chat-warn-send" variant="secondary" label={t('chat.warn.send')} fullWidth onPress={() => { setSheet(null); deliver(); }} />
        <Button testID="chat-warn-edit" label={t('chat.warn.edit')} fullWidth onPress={() => setSheet(null)} />
      </Sheet>
      <Sheet visible={typeof sheet === 'object' && sheet !== null} onClose={() => setSheet(null)} testID="msg-menu">
        <Button
          testID="msg-copy"
          variant="secondary"
          label={t('chat.copy')}
          fullWidth
          onPress={() => {
            if (typeof sheet === 'object' && sheet) void navigator.clipboard?.writeText(sheet.msg.body).catch(() => {});
            setSheet(null);
            toast.show(t('chat.copied'), 'success');
          }}
        />
        <Button testID="msg-report" variant="secondary" label={t('chat.report')} fullWidth onPress={() => guard('report', () => { const m = typeof sheet === 'object' && sheet ? sheet.msg : null; setSheet(null); if (m) setReport({ targetType: 'message', targetId: m.id, targetUserId: m.from, targetName: person.nickname, snapshot: m.body }); })} />
        <Button variant="ghost" label={t('common.close')} fullWidth onPress={() => setSheet(null)} />
      </Sheet>
      <ReportSheet target={report} onClose={() => setReport(null)} />
    </ChatShell>
  );
}

const styles = StyleSheet.create({
  avatar: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  msg: { maxWidth: '88%', gap: space[1] },
  mine: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  theirs: { alignSelf: 'flex-start', alignItems: 'flex-start' },
  bubble: { borderRadius: radius.card, paddingHorizontal: space[4], paddingVertical: space[3] },
  meta: { flexDirection: 'row', gap: space[3], alignItems: 'center' },
  aiMine: { alignItems: 'flex-end' },
});
