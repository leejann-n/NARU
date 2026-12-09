import { useCallback } from 'react';
import { useSession } from '@/features/auth/session';
import type { SettingsPatch } from '@/features/auth/api';
import { useToast } from '@/ui/Toast';
import { useTheme } from '@/ui/theme';

/** 설정 변경: 기기에 먼저 적용하고(즉시 반응), 로그인 상태면 서버(`update_my_settings`)에도 저장한다. 실패해도 화면은 되돌리지 않고 알려 준다. */
export function useSaveSettings() {
  const { api, mode, refresh } = useSession();
  const { t } = useTheme();
  const toast = useToast();
  return useCallback(
    async (patch: SettingsPatch) => {
      if (mode !== 'user') return;   // 둘러보기 중에는 서버에 아무것도 쓰지 않는다 (A-09)
      try {
        await api.updateSettings(patch);
        await refresh();
      } catch {
        toast?.show(t('settings.saveError'), 'info');
      }
    },
    [api, mode, refresh, t, toast],
  );
}
