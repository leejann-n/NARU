import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Sparkles } from 'lucide-react-native';
import { useDemoGuard } from '@/features/demo/DemoGate';
import { aiCharactersFor, friendsOf, incomingRequests, respondRequest, type Me } from '@/features/world/social';
import { Badge } from '@/ui/Badge';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { EmptyState } from '@/ui/EmptyState';
import { ListRow } from '@/ui/ListRow';
import { Section } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { useTheme } from '@/ui/theme';
import { space } from '@/ui/tokens';
import { FLAG } from './useExchangeMe';

/** X-05 받은 신청 · 내 친구 목록 · AI 캐릭터 입구. */
export function FriendsTab({ me, rev }: { me: Me; rev: number }) {
  const { t, locale } = useTheme();
  const router = useRouter();
  const guard = useDemoGuard();
  const incoming = incomingRequests(me.id, rev);
  const friends = friendsOf(me.id, rev);
  const chars = aiCharactersFor(me);
  return (
    <View style={styles.stack}>
      {incoming.length ? (
        <Section title={t('ex.incoming')}>
          <View testID="incoming-list" style={styles.stack}>
            {incoming.map(({ req, person }) => (
              <Card key={req.id} testID={`incoming-${person.id}`} style={styles.incoming}>
                <View style={styles.who}>
                  <Text variant="callout">{person.nickname}</Text>
                  <Text variant="body">{FLAG[person.country]}</Text>
                  <Badge kind="demo" label={t('badge.demo')} />
                </View>
                <View style={styles.btns}>
                  <Button testID={`accept-${person.id}`} label={t('ex.accept')} onPress={() => guard('friend_request', () => respondRequest(me.id, req.id, true))} />
                  <Button testID={`decline-${person.id}`} variant="secondary" label={t('ex.decline')} onPress={() => guard('friend_request', () => respondRequest(me.id, req.id, false))} />
                </View>
              </Card>
            ))}
          </View>
        </Section>
      ) : null}
      <Section title={t('ex.friends')}>
        {friends.length === 0 ? (
          <EmptyState testID="friends-empty" title={t('ex.friends.empty.title')} body={t('ex.friends.empty.body')} />
        ) : (
          <View testID="friend-list">
            {friends.map(({ person, last }, i) => (
              <ListRow
                key={person.id}
                testID={`friend-${person.id}`}
                title={`${FLAG[person.country]} ${person.nickname}`}
                subtitle={last ? last.body : t('ex.friends.last')}
                last={i === friends.length - 1}
                onPress={() => router.push({ pathname: '/chat/[id]', params: { id: person.id } })}
              />
            ))}
          </View>
        )}
      </Section>
      {chars.length ? (
        <Section title={t('ex.ai.section')}>
          <Text variant="caption" color="inkMuted">{t('ex.ai.note')}</Text>
          <View testID="ai-list">
            {chars.map((a, i) => (
              <ListRow
                key={a.id}
                testID={`aichar-${a.id}`}
                icon={Sparkles}
                title={locale === 'ja' ? a.name_ja : a.name_ko}
                subtitle={locale === 'ja' ? a.role_ja : a.role_ko}
                last={i === chars.length - 1}
                onPress={() => router.push({ pathname: '/ai/[id]', params: { id: a.id } })}
              />
            ))}
          </View>
        </Section>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: space[3] },
  incoming: { gap: space[3] },
  who: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  btns: { flexDirection: 'row', gap: space[2] },
});
