// 촉감 피드백. 웹 · 미지원 기기에서는 조용히 무시한다. (DESIGN.md 5장)
import * as Haptics from 'expo-haptics';

const safe = (fn: () => Promise<void>) => {
  try {
    fn().catch(() => {});
  } catch {
    // ignore
  }
};

export const haptics = {
  light: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  medium: () => safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)),
  selection: () => safe(() => Haptics.selectionAsync()),
  success: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: () => safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
};

export type HapticKind = keyof typeof haptics;
