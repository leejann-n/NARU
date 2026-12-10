import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, SlideOutLeft, useReducedMotion } from 'react-native-reanimated';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { MORE_RECOMMENDATIONS_COUNT, TOKEN_COST_FRIEND_REQUEST, TOKEN_COST_MORE_RECOMMENDATIONS, FREE_FRIEND_REQUESTS_PER_DAY, FREE_RECOMMENDATIONS_PER_DAY } from '@/core/constants';
import { interestKey } from '@/features/auth/catalog';
import { useDemoGuard } from '@/features/demo/DemoGate';
import { recommendationState, sendRequest, skipRecommendation, unlockMore, type Me, type RecCard } from '@/features/world/social';
import type { TKey } from '@/i18n';
import { Button } from '@/ui/Button';
import { EmptyState } from '@/ui/EmptyState';
import { LockedCard } from '@/ui/LockedCard';
import { PressableScale } from '@/ui/motion';
import { ProfileCard } from '@/ui/ProfileCard';
import { Sheet } from '@/ui/Sheet';
import { Text } from '@/ui/Text';
import { useToast } from '@/ui/Toast';
import { useTheme } from '@/ui/theme';
import { space } from '@/ui/tokens';
import { FLAG } from './useExchangeMe';

type Confirm = { kind: 'request'; card: RecCard } | { kind: 'unlock' } | { kind: 'insufficient'; cost: number } | null;

/** X-01 ~ X-04: 한 장씩 추천 · 이유 · 11번째부터 가림 · 신청 비용 확인. */
export function RecommendTab({ me, rev }: { me: Me; rev: number }) {
  const { t, c } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const guard = useDemoGuard();
  const reduce = useReducedMotion();
  const [why, setWhy] = useState(false);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [leaving, setLeaving] = useState(false);

  const s = recommendationState(me, rev);
  const list = (ids: readonly string[]) => ids.map((i) => t(interestKey(i))).join(' · ');
  const lang = (l: string) => t(`ex.lang.${l}` as TKey);
  const levelOf = (id: string) => t(`profile.level.${id === 'advanced' ? 'intermediate_plus' : id}` as TKey);

  // 카드가 옆으로 빠지는 모션(넘기기 · 신청) — 끝난 뒤 다음 카드가 들어온다.
  const advance = (run: () => void) => {
    setWhy(false);
    if (reduce) return run();
    setLeaving(true);
    setTimeout(() => {
      run();
      setLeaving(false);
    }, 180);
  };

  const doRequest = (card: RecCard) => {
    const r = sendRequest(me, card.person.id);
    if (r.ok) {
      setConfirm(null);
      toast.show(t('ex.requestSent', { name: card.person.nickname }), 'success');
    } else if (r.reason === 'insufficient') setConfirm({ kind: 'insufficient', cost: TOKEN_COST_FRIEND_REQUEST });
    else setConfirm(null);
  };

  const onAccept = (card: RecCard) =>
    guard('friend_request', () => {
      if (s.requestCost > 0) setConfirm({ kind: 'request', card });
      else advance(() => doRequest(card));
    });

  if (s.state === 'empty') return <EmptyState testID="rec-empty" title={t('ex.empty.title')} body={t('ex.empty.body')} />;

  const sheet = (
    <Sheet visible={confirm !== null} onClose={() => setConfirm(null)} title={confirm?.kind === 'insufficient' ? t('ex.insufficient.title') : confirm?.kind === 'unlock' ? t('ex.unlock.title', { n: MORE_RECOMMENDATIONS_COUNT }) : t('ex.confirm.title')} testID="rec-sheet">
      {confirm?.kind === 'request' ? (
        <>
          <Text variant="body" color="inkMuted">{t('ex.confirm.body', { free: FREE_FRIEND_REQUESTS_PER_DAY, cost: TOKEN_COST_FRIEND_REQUEST })}</Text>
          <Button testID="rec-confirm-ok" label={t('ex.confirm.ok', { cost: TOKEN_COST_FRIEND_REQUEST })} fullWidth onPress={() => advance(() => doRequest(confirm.card))} />
        </>
      ) : null}
      {confirm?.kind === 'unlock' ? (
        <>
          <Text variant="body" color="inkMuted">{t('ex.unlock.body', { cost: TOKEN_COST_MORE_RECOMMENDATIONS, tokens: s.tokens })}</Text>
          <Button
            testID="rec-unlock-ok"
            label={t('ex.unlock.ok', { cost: TOKEN_COST_MORE_RECOMMENDATIONS })}
            fullWidth
            onPress={() => {
              const r = unlockMore(me);
              if (r === 'ok') {
                setConfirm(null);
                toast.show(t('ex.unlocked', { n: MORE_RECOMMENDATIONS_COUNT }), 'success');
              } else setConfirm({ kind: 'insufficient', cost: TOKEN_COST_MORE_RECOMMENDATIONS });
            }}
          />
        </>
      ) : null}
      {confirm?.kind === 'insufficient' ? (
        <Text testID="rec-insufficient" variant="body" color="inkMuted">{t('ex.insufficient.body', { cost: confirm.cost, tokens: s.tokens })}</Text>
      ) : null}
      <Button variant="ghost" label={t('common.close')} fullWidth onPress={() => setConfirm(null)} />
    </Sheet>
  );

  if (s.state === 'locked') {
    return (
      <View style={styles.stack}>
        <Text variant="caption" color="inkMuted" align="right">{t('ex.today', { n: s.visible, total: s.visible })}</Text>
        <View testID="rec-locked">
          <LockedCard
            title={t('ex.locked.title', { n: FREE_RECOMMENDATIONS_PER_DAY })}
            body={t('ex.locked.body', { n: FREE_RECOMMENDATIONS_PER_DAY })}
            ctaLabel={t('ex.locked.cta', { cost: TOKEN_COST_MORE_RECOMMENDATIONS, n: MORE_RECOMMENDATIONS_COUNT })}
            onCta={() => setConfirm({ kind: 'unlock' })}
          />
        </View>
        <View style={styles.tokenRow}>
          <Text variant="caption" color="inkMuted" testID="rec-tokens">{t('ex.myTokens', { n: s.tokens })}</Text>
          <PressableScale accessibilityRole="button" accessibilityLabel={t('ex.earnTokens')} haptic={false} onPress={() => router.push('/my')}>
            <Text variant="caption" color="inkMuted">{t('ex.earnTokens')} ›</Text>
          </PressableScale>
        </View>
        {sheet}
      </View>
    );
  }

  const card = s.current!;
  const p = card.person;
  const r = card.reasons;
  const country = p.country;
  return (
    <View style={styles.stack}>
      <Animated.View key={p.id} entering={reduce ? undefined : FadeIn.duration(200)} exiting={SlideOutLeft.duration(180)} style={leaving ? { opacity: 0.4 } : undefined}>
        <ProfileCard
          testID="rec-card"
          name={p.nickname}
          flag={FLAG[country]}
          demo
          counter={t('ex.today', { n: s.shown, total: s.visible })}
          meta={t('ex.learning', { lang: lang(me.native), level: levelOf(p.level) })}
          tags={p.interests.map((i) => t(interestKey(i)))}
          skipLabel={t('ex.skip')}
          acceptLabel={t('ex.request')}
          footnote={s.requestCost > 0 ? t('ex.costLine', { n: s.requestCost }) : t('ex.freeLeft', { n: s.freeLeft })}
          onSkip={() => advance(() => skipRecommendation(me))}
          onAccept={() => onAccept(card)}
          extra={
            <View style={styles.why}>
              <PressableScale testID="rec-why-toggle" accessibilityRole="button" accessibilityState={{ expanded: why }} aria-expanded={why} haptic={false} onPress={() => setWhy(!why)} style={styles.whyHead}>
                <Text variant="caption" color="inkMuted">{t('ex.reason')}</Text>
                {why ? <ChevronUp size={14} color={c.inkMuted} /> : <ChevronDown size={14} color={c.inkMuted} />}
              </PressableScale>
              {why ? (
                <View testID="rec-why" style={styles.whyBody}>
                  {r.common.length ? <Text variant="caption">{t('ex.reason.common', { list: list(r.common) })}</Text> : null}
                  <Text variant="caption">{t('ex.reason.theyKnow', { list: list(r.theyKnow) })}</Text>
                  <Text variant="caption">{t('ex.reason.iCanTeach', { list: list(r.iCanTeach) })}</Text>
                </View>
              ) : null}
            </View>
          }
        />
      </Animated.View>
      {sheet}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space[3] },
  tokenRow: { flexDirection: 'row', justifyContent: 'space-between' },
  why: { alignSelf: 'stretch', alignItems: 'center', gap: space[2] },
  whyHead: { flexDirection: 'row', alignItems: 'center', gap: space[1], minHeight: 32 },
  whyBody: { alignSelf: 'stretch', gap: space[1], alignItems: 'flex-start' },
});
