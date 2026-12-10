import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { CircleCheck, Info } from 'lucide-react-native';
import Animated, { FadeInDown, FadeOut, useReducedMotion } from 'react-native-reanimated';
import { haptics } from '@/lib/haptics';
import { Text } from './Text';
import { useTheme } from './theme';
import { icon, layout, motion, radius, shadow, space } from './tokens';

export type ToastKind = 'success' | 'info';

interface ToastApi {
  show: (message: string, kind?: ToastKind) => void;
}

const Ctx = createContext<ToastApi>({ show: () => {} });

/** 하단 토스트, 2.4초. 성공이면 success 햅틱. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const { c } = useTheme();
  const reduce = useReducedMotion();
  const [toast, setToast] = useState<{ id: number; message: string; kind: ToastKind } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seq = useRef(0);

  const show = useCallback((message: string, kind: ToastKind = 'info') => {
    if (timer.current) clearTimeout(timer.current);
    seq.current += 1;
    setToast({ id: seq.current, message, kind });
    if (kind === 'success') haptics.success();
    timer.current = setTimeout(() => setToast(null), motion.toastMs);
  }, []);

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  const api = useMemo(() => ({ show }), [show]);
  const Icon = toast?.kind === 'success' ? CircleCheck : Info;

  return (
    <Ctx.Provider value={api}>
      {children}
      {toast ? (
        <View pointerEvents="none" style={styles.host}>
          <Animated.View
            key={toast.id}
            entering={reduce ? undefined : FadeInDown.duration(200)}
            exiting={FadeOut.duration(150)}
            accessibilityLiveRegion="polite"
            accessibilityRole="alert"
            style={[styles.toast, shadow.floating, { backgroundColor: c.primaryBg }]}
          >
            <Icon size={18} strokeWidth={icon.stroke} color={c.primaryFg} />
            <Text variant="callout" color="primaryFg">
              {toast.message}
            </Text>
          </Animated.View>
        </View>
      ) : null}
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);

const styles = StyleSheet.create({
  host: { position: 'absolute', left: 0, right: 0, bottom: 124, alignItems: 'center', paddingHorizontal: layout.screenX },
  toast: { flexDirection: 'row', alignItems: 'center', gap: space[2], minHeight: 44, paddingHorizontal: space[5], borderRadius: radius.pill },
});
