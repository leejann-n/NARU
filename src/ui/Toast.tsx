import { createContext, useCallback, useId, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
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
  /** 화면이 가리는 하단 영역(하단 CTA 바 · 탭 바) 높이를 알린다. 가장 나중에 등록한 화면이 이긴다. */
  setInset: (id: string, px: number | null) => void;
  /** 토스트가 떠 있는 동안 true — 화면은 스크롤 끝 여백을 토스트 높이만큼 늘린다. */
  visible: boolean;
}

/** 토스트 높이(minHeight 44) + 위아래 간격. */
export const TOAST_SPACE = 44 + space[3];

const Ctx = createContext<ToastApi>({ show: () => {}, setInset: () => {}, visible: false });

/** Screen이 쓴다: 이 화면의 하단 고정 영역 높이. 토스트는 항상 그 바로 위에 뜬다. */
export function useToastInset(px: number) {
  const { setInset } = useContext(Ctx);
  const id = useId();
  useEffect(() => {
    setInset(id, px);
    return () => setInset(id, null);
  }, [id, px, setInset]);
}

/** 하단 토스트, 2.4초. 하단 CTA 바 · 탭 바 바로 위에 뜬다. 성공이면 success 햅틱. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const { c } = useTheme();
  const reduce = useReducedMotion();
  const [toast, setToast] = useState<{ id: number; message: string; kind: ToastKind } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const seq = useRef(0);
  const insets = useRef(new Map<string, number>());
  const [inset, setInsetState] = useState(0);
  const setInset = useCallback((id: string, px: number | null) => {
    if (px === null) insets.current.delete(id);
    else insets.current.set(id, px);
    const last = [...insets.current.values()].pop() ?? 0;
    setInsetState(last);
  }, []);

  const show = useCallback((message: string, kind: ToastKind = 'info') => {
    if (timer.current) clearTimeout(timer.current);
    seq.current += 1;
    setToast({ id: seq.current, message, kind });
    if (kind === 'success') haptics.success();
    timer.current = setTimeout(() => setToast(null), motion.toastMs);
  }, []);

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);
  const api = useMemo(() => ({ show, setInset, visible: !!toast }), [show, setInset, toast]);
  const Icon = toast?.kind === 'success' ? CircleCheck : Info;

  return (
    <Ctx.Provider value={api}>
      {children}
      {toast ? (
        <View pointerEvents="none" style={[styles.host, { bottom: inset + space[3] }]}>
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
  host: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: layout.screenX },
  toast: { flexDirection: 'row', alignItems: 'center', gap: space[2], minHeight: 44, paddingHorizontal: space[5], borderRadius: radius.pill },
});
