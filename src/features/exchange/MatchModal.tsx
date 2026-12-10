import { useEffect } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { MessageCircle } from 'lucide-react-native';
import { usePathname, useRouter } from 'expo-router';
import { dismissMatch, nextMatch } from '@/features/world/social';
import { useWorld } from '@/features/world/useWorld';
import { Button } from '@/ui/Button';
import { Text } from '@/ui/Text';
import { useTheme } from '@/ui/theme';
import { layout, radius, shadow, shared, space } from '@/ui/tokens';
import { personById } from './people';
import { useExchangeMe } from './useExchangeMe';

/** X-05 매칭 모달: 친구가 되면 말풍선 아이콘이 튀어오른다. 어느 화면에서든 뜬다. */
export function MatchModal() {
  const { c, t } = useTheme();
  const router = useRouter();
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const { rev } = useWorld();
  const { me } = useExchangeMe();
  const friendId = me ? nextMatch(me.id, rev) : undefined;
  const person = friendId ? personById(friendId) : undefined;
  const pop = useSharedValue(0);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: 0.4 + pop.value * 0.6 }, { translateY: (1 - pop.value) * 24 }], opacity: Math.min(1, pop.value * 1.5) }));

  useEffect(() => {
    if (!person) return;
    pop.set(0);
    pop.set(reduce ? 1 : withSequence(withSpring(1.12, { damping: 6, stiffness: 160 }), withTiming(1, { duration: 140 })));
  }, [person, reduce, pop]);

  if (!me || !person) return null;
  const close = () => dismissMatch(me.id);
  return (
    <Modal transparent visible animationType="fade" onRequestClose={close} statusBarTranslucent>
      <View style={[styles.scrim, { backgroundColor: c.scrim }]}>
        <View testID="match-modal" accessibilityViewIsModal style={[styles.card, shadow.floating, { backgroundColor: c.surface, borderColor: c.line }]}>
          <Animated.View style={[styles.art, anim]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <MessageCircle size={56} strokeWidth={1.75} color={shared.accept} fill={shared.accept} style={styles.bubbleBack} />
            <MessageCircle size={56} strokeWidth={1.75} color={c.ink} fill={c.surface} style={styles.bubbleFront} />
          </Animated.View>
          <Text variant="title2" align="center" accessibilityRole="header">{t('ex.matched', { name: person.nickname })}</Text>
          <View style={styles.btns}>
            <Button
              testID="match-chat"
              label={t('ex.matched.chat')}
              fullWidth
              onPress={() => {
                close();
                // 이미 그 사람의 채팅 화면이면 새로 쌓지 않고 닫기만 한다(읽기 전용이던 화면이 열린 입력창이 된다).
                if (pathname !== `/chat/${person.id}`) router.push({ pathname: '/chat/[id]', params: { id: person.id } });
              }}
            />
            <Button testID="match-close" variant="secondary" label={t('ex.matched.close')} fullWidth onPress={close} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: layout.screenX },
  card: { width: '100%', maxWidth: 340, borderRadius: radius.sheet, borderWidth: 1, padding: space[6], gap: space[4], alignItems: 'center' },
  art: { width: 96, height: 72, marginTop: space[2] },
  bubbleBack: { position: 'absolute', left: 0, top: 8 },
  bubbleFront: { position: 'absolute', left: 36, top: 0 },
  btns: { alignSelf: 'stretch', gap: space[2] },
});
