import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { UserPlus, X } from 'lucide-react-native';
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
  /** 이름 옆 국기 */
  flag?: string;
  /** 오른쪽 위 "오늘 n/10" 같은 작은 표시 */
  counter?: string;
  /** 태그 아래(추천 이유 같은 접이식 블록) */
  extra?: ReactNode;
  /** 버튼 아래 작은 안내(남은 무료 횟수 · 비용) */
  footnote?: string;
  skipLabel?: string;
  acceptLabel?: string;
  testID?: string;
  onAccept?: () => void;
  onSkip?: () => void;
}

/** 추천 카드. 사진 대신 큰 이니셜 원 + 부드러운 배경(사진은 출시 범위 밖). */
export function ProfileCard({ name, meta, tags, demo, flag, counter, extra, footnote, skipLabel, acceptLabel, testID, onAccept, onSkip }: ProfileCardProps) {
  const { c, t } = useTheme();
  return (
    <Card large style={styles.card} testID={testID}>
      {counter ? (
        <Text variant="caption" color="inkMuted" style={styles.counter}>
          {counter}
        </Text>
      ) : null}
      <View style={[styles.initial, { backgroundColor: c.surfaceSunken, borderColor: c.line }]}>
        <Text variant="display" accessibilityElementsHidden importantForAccessibility="no">
          {Array.from(name)[0] ?? ''}
        </Text>
      </View>
      <View style={styles.nameRow}>
        <Text variant="title2">{name}</Text>
        {flag ? <Text variant="body" accessibilityElementsHidden importantForAccessibility="no">{flag}</Text> : null}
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
      {extra}
      <View style={styles.actions}>
        <PressableScale testID="rec-skip" accessibilityRole="button" accessibilityLabel={skipLabel ?? t('profile.skip')} onPress={onSkip} style={[styles.circle, { borderColor: c.lineStrong, backgroundColor: c.surface }]}>
          <X size={icon.size} strokeWidth={icon.stroke} color={c.ink} />
        </PressableScale>
        <PressableScale testID="rec-accept" accessibilityRole="button" accessibilityLabel={acceptLabel ?? t('profile.accept')} haptic="success" onPress={onAccept} style={[styles.circle, { borderColor: shared.accept, backgroundColor: shared.accept }]}>
          <UserPlus size={icon.size} strokeWidth={2.25} color={shared.white} />
        </PressableScale>
      </View>
      {footnote ? (
        <Text variant="caption" color="inkMuted" align="center">
          {footnote}
        </Text>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', gap: space[2] },
  counter: { alignSelf: 'flex-end' },
  initial: { width: 112, height: 112, borderRadius: 56, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: space[2] },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: space[1], justifyContent: 'center' },
  actions: { flexDirection: 'row', gap: space[6], marginTop: space[4] },
  circle: { width: 56, height: 56, borderRadius: 28, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
