import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSession } from '@/features/auth/session';
import { useDemoGuard } from '@/features/demo/DemoGate';
import { confirmSlang, saveSlang, slangList } from '@/features/world/learn';
import { useMe } from '@/features/world/useMe';
import type { Language } from '@/core/types';
import { AiBadge } from '@/ui/AiBadge';
import { Badge } from '@/ui/Badge';
import { Button } from '@/ui/Button';
import { Card } from '@/ui/Card';
import { EmptyState } from '@/ui/EmptyState';
import { Screen } from '@/ui/Screen';
import { SegmentedTabs } from '@/ui/SegmentedTabs';
import { Text } from '@/ui/Text';
import { useToast } from '@/ui/Toast';
import { useTheme } from '@/ui/theme';
import { space } from '@/ui/tokens';

/** L-10 요즘 현지인은: 다크 카드 목록, 한국어 / 日本語 탭, 확인 중 · 원어민 확인됨, AI 초안 배지, 저장 · 맞아요. */
export function SlangScreen() {
  const { t, locale } = useTheme();
  const router = useRouter();
  const toast = useToast();
  const guard = useDemoGuard();
  const { mode } = useSession();
  const me = useMe();
  const [lang, setLang] = useState<Language>(locale === 'ja' ? 'ko' : 'ja');
  const user = mode === 'user' && me.ready;
  void me.rev;
  const list = user ? slangList(me.uid, lang) : [];

  return (
    <Screen testID="screen-slang" title={t('slang.title')} onBack={() => router.back()}>
      <SegmentedTabs
        testID="slang-tabs"
        value={lang}
        onChange={setLang}
        options={[
          { value: 'ko', label: t('slang.lang.ko') },
          { value: 'ja', label: t('slang.lang.ja') },
        ]}
      />
      {list.length === 0 ? <EmptyState title={t('slang.empty')} /> : null}
      {list.map((s, idx) => {
        const canConfirm = me.profile?.native_language === s.language;
        const hero = idx === 0;   // 맨 위 대표 카드 1개만 어둡게
        const fg = hero ? 'white' : 'ink';
        const sub = hero ? 'white' : 'inkMuted';
        const btn = hero ? 'inverse' : 'secondary';
        return (
          <Card key={s.id} inverted={hero} testID={`slang-${s.id}`} style={styles.card}>
            <View style={styles.row}>
              <Text variant="title1" color={fg} lang={s.language}>{s.term}</Text>
              <Badge kind="level" label={s.verified ? t('slang.status.verified') : t('slang.status.checking')} />
              {s.aiDraft && !s.verified ? <AiBadge kind="draft" /> : null}
            </View>
            <Text variant="body" color={fg}>{locale === 'ja' ? s.meaning_ja : s.meaning_ko}</Text>
            <Text variant="caption" color={sub}>{`${t('slang.example')}: ${s.example}`}</Text>
            <Text variant="caption" color={sub}>{t('slang.count', { n: Math.min(s.count, 3) })}</Text>
            <View style={styles.actions}>
              <Button testID={`slang-save-${s.id}`} variant={btn} style={styles.act} label={s.saved ? t('slang.saved') : t('slang.save')} onPress={() => guard('save', () => saveSlang(me.uid, s.id))} />
              {canConfirm ? (
                <Button
                  testID={`slang-confirm-${s.id}`}
                  variant={btn} style={styles.act}
                  label={s.confirmedByMe ? t('slang.confirmed') : t('slang.confirm')}
                  disabled={s.confirmedByMe}
                  onPress={() => guard('answer', () => {
                    const r = confirmSlang(me.uid, me.profile!.native_language, s.id);
                    if (r === 'ok') toast.show(t('slang.confirmed'), 'success');
                  })}
                />
              ) : null}
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space[2], flexWrap: 'wrap' },
  card: { gap: space[2] },
  actions: { flexDirection: 'row', gap: space[2], marginTop: space[2] },
  act: { flex: 1, minHeight: 44, paddingHorizontal: space[3] },
});
