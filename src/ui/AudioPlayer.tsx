import { StyleSheet, View } from 'react-native';
import { Pause, Play } from 'lucide-react-native';
import { PressableScale } from './motion';
import { Text } from './Text';
import { useTheme } from './theme';
import { icon, radius, space } from './tokens';

export interface AudioPlayerProps {
  playing?: boolean;
  durationSec: number;
  onToggle?: () => void;
  testID?: string;
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** ▶ 듣기 알약 + 길이. */
export function AudioPlayer({ playing, durationSec, onToggle, testID }: AudioPlayerProps) {
  const { c, t } = useTheme();
  const Icon = playing ? Pause : Play;
  const label = playing ? t('audio.pause') : t('audio.play');
  return (
    <PressableScale testID={testID} accessibilityRole="button" accessibilityLabel={`${label} ${fmt(durationSec)}`} onPress={onToggle} style={[styles.pill, { backgroundColor: c.surfaceSunken, borderColor: c.lineStrong }]}>
      <View style={styles.inner}>
        <Icon size={16} strokeWidth={icon.stroke} color={c.ink} fill={c.ink} />
        <Text variant="callout">{label}</Text>
        <Text variant="caption" color="inkMuted">
          {fmt(durationSec)}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  pill: { minHeight: 44, paddingHorizontal: space[4], borderRadius: radius.pill, borderWidth: 1, justifyContent: 'center', alignSelf: 'flex-start' },
  inner: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
});
