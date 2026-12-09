import type { TKey } from '@/i18n';
import { EmptyState } from './EmptyState';
import { Screen } from './Screen';
import { useTheme } from './theme';

/** 이후 단계에서 채워질 화면 자리. 제목만 있고 "준비 중" 빈 상태를 보여 준다. */
export function Placeholder({ titleKey, tabs }: { titleKey: TKey; tabs?: boolean }) {
  const { t } = useTheme();
  return (
    <Screen title={t(titleKey)} tabs={tabs}>
      <EmptyState title={t(titleKey)} body={t('placeholder.body')} />
    </Screen>
  );
}
