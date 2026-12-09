import { useAsync } from '@/lib/useAsync';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { useSession } from '@/features/auth/session';
import type { LegalDoc } from '@/features/auth/api';
import { Button } from '@/ui/Button';
import { Sheet } from '@/ui/Sheet';
import { SimpleMarkdown } from '@/ui/SimpleMarkdown';
import { Skeleton } from '@/ui/Skeleton';
import { Text } from '@/ui/Text';
import { useTheme } from '@/ui/theme';

/** 약관 · 처리방침 전문 시트 (`legal_documents`). 로딩 · 오류 · 본문 세 상태. */
export function LegalSheet({ kind, title, onClose }: { kind: string | null; title: string; onClose: () => void }) {
  const { api } = useSession();
  const { t, locale } = useTheme();
  const { height } = useWindowDimensions();
  const q = useAsync<LegalDoc | null>(() => (kind ? api.legalDocument(kind, locale) : Promise.resolve(null)), [kind, locale]);
  const doc: LegalDoc | null | 'error' = q.failed || (!q.loading && kind !== null && q.data === null) ? 'error' : q.data;

  return (
    <Sheet visible={kind !== null} onClose={onClose} title={title} testID="legal-sheet">
      <View style={{ maxHeight: height * 0.6 }}>
        <ScrollView showsVerticalScrollIndicator={false}>
          {doc === null ? (
            <View style={{ gap: 10 }}>
              <Text variant="caption" color="inkMuted">{t('consent.docLoading')}</Text>
              <Skeleton height={14} />
              <Skeleton height={14} width="80%" />
              <Skeleton height={14} width="90%" />
            </View>
          ) : doc === 'error' ? (
            <View style={{ gap: 12 }}>
              <Text variant="body" color="dangerText">{t('consent.docError')}</Text>
              <Button label={t('common.retry')} variant="secondary" onPress={q.reload} />
            </View>
          ) : (
            <SimpleMarkdown md={doc.body_md} />
          )}
        </ScrollView>
      </View>
      <Button label={t('common.close')} variant="secondary" fullWidth onPress={onClose} />
    </Sheet>
  );
}
