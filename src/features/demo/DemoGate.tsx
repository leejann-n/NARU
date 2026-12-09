import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { handleDemoAction, type DemoAction } from '@/core/demo';
import { useSession } from '@/features/auth/session';
import { Button } from '@/ui/Button';
import { Sheet } from '@/ui/Sheet';
import { Text } from '@/ui/Text';
import { useTheme } from '@/ui/theme';

type Guard = (action: DemoAction, run?: () => void) => void;
const Ctx = createContext<Guard>((_a, run) => run?.());

/**
 * 둘러보기(A-09)의 쓰기 차단 관문. 화면의 모든 "쓰기" 버튼은 이걸 거친다:
 * 데모 세션이면 쓰기 동작은 실행하지 않고 가입 유도 시트만 띄운다. 로그인한 사용자는 그대로 실행한다.
 */
export function DemoGateProvider({ children }: { children: ReactNode }) {
  const { mode, signOut } = useSession();
  const { t } = useTheme();
  const [open, setOpen] = useState(false);

  const guard = useCallback<Guard>(
    (action, run) => {
      if (mode !== 'demo') {
        run?.();
        return;
      }
      const r = handleDemoAction(action);
      if (r.execute) run?.();
      if (r.signupPrompt) setOpen(true);
    },
    [mode],
  );
  const value = useMemo(() => guard, [guard]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <Sheet visible={open} onClose={() => setOpen(false)} title={t('demo.signup.title')} testID="demo-signup-sheet">
        <Text variant="body" color="inkMuted">{t('demo.signup.body')}</Text>
        <Button
          testID="demo-signup-cta"
          label={t('demo.signup.cta')}
          fullWidth
          onPress={() => {
            setOpen(false);
            void signOut();   // 데모를 끝내고 로그인 화면으로
          }}
        />
        <Button testID="demo-signup-later" label={t('demo.signup.later')} variant="ghost" fullWidth onPress={() => setOpen(false)} />
      </Sheet>
    </Ctx.Provider>
  );
}

export const useDemoGuard = () => useContext(Ctx);
