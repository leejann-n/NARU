import { StyleSheet, View } from 'react-native';
import { Check, X } from 'lucide-react-native';
import { Badge } from './Badge';
import { Card } from './Card';
import { PressableScale } from './motion';
import { Text } from './Text';
import { useTheme } from './theme';
import { icon, shared, space } from './tokens';

export interface ProfileCardProps {
  name: string;
  meta: string;
  tags?: readonly string[];
  demo?: boolean;
  onAccept?: () => void;
  onSkip?: () => void;
}

/** 추천 카드. 사진 대신 큰 이니셜 원 + 부드러운 배경(사진은 출시 범위 밖). */
export function ProfileCard({ name, meta, tags, demo, onAccept, onSkip }: ProfileCardProps) {
  const { c, t } = useTheme();
  return (
    <Card large style={styles.card}>
      <View style={[styles.initial, { backgroundColor: c.surfaceSunken, borderColor: c.line }]}>
        <Text variant="display" accessibilityElementsHidden importantForAccessibility="no">
          {Array.from(name)[0] ?? ''}
        </Text>
      </View>
      <View style={styles.nameRow}>
        <Text variant="title2">{name}</Text>
        {demo ? <Badge kind="demo" label={t('badge.demo')} /> : null}
      </View>
      <Text variant="caption" color="inkMuted">
        {meta}
      </Text>
      {tags?.length ? (
        <View style={styles.tags}>
          {tags.map((tag) => (
            <Badge key={tag} kind="level" label={tag} />
          ))}
        </View>
      ) : null}
      <View style={styles.actions}>
        <PressableScale accessibilityRole="button" accessibilityLabel={t('profile.skip')} onPress={onSkip} style={[styles.circle, { borderColor: c.lineStrong, backgroundColor: c.surface }]}>
          <X size={icon.size} strokeWidth={icon.stroke} color={c.ink} />
        </PressableScale>
        <PressableScale accessibilityRole="button" accessibilityLabel={t('profile.accept')} haptic="success" onPress={onAccept} style={[styles.circle, { borderColor: shared.accept, backgroundColor: shared.accept }]}>
          <Check size={icon.size} strokeWidth={2.25} color={shared.white} />
        </PressableScale>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', gap: space[2] },
  initial: { width: 112, height: 112, borderRadius: 56, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: space[2] },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: space[1], justifyContent: 'center' },
  actions: { flexDirection: 'row', gap: space[6], marginTop: space[4] },
  circle: { width: 56, height: 56, borderRadius: 28, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
