import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { validateInterests } from '@/core/onboarding';
import { AuthError } from '@/features/auth/api';
import { INTEREST_IDS, TEACH_IDS, interestKey, teachKey } from '@/features/auth/catalog';
import { StepBar } from '@/features/auth/StepBar';
import { useSession } from '@/features/auth/session';
import type { TKey } from '@/i18n';
import { Button } from '@/ui/Button';
import { Chip } from '@/ui/Chip';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { TopBar } from '@/ui/TopBar';
import { useTheme } from '@/ui/theme';
import { space } from '@/ui/tokens';

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

/** 프로필 2단계: 관심사 3개 이상 · 알려 줄 수 있는 것(선택). 끝나면 `complete_profile` 한 번으로 서버가 그룹까지 계산한다. */
export default function ProfileStep2() {
  const { t, locale } = useTheme();
  const router = useRouter();
  const { draft, completeProfile } = useSession();
  const [interests, setInterests] = useState<string[]>([]);
  const [teach, setTeach] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const v = validateInterests(interests);

  const finish = async () => {
    const s = draft.step1;
    if (!s || !v.ok || !s.gender || !s.country || !s.nativeLanguage || !s.level) return;
    setBusy(true);
    setError(null);
    try {
      await completeProfile({
        nickname: s.nickname, country: s.country, nativeLanguage: s.nativeLanguage, level: s.level, interests, canTeach: teach,
        birthDate: s.birthDate, gender: s.gender, uiLanguage: locale, consents: draft.consents,
      });
    } catch (e) {
      if (e instanceof AuthError) setError(t(`auth.err.${e.code}` as TKey));
      else if (e instanceof Error && e.message === 'naru:nickname_taken') {
        setError(t('profile.nick.taken'));
        router.back();   // 닉네임을 다시 고르게 1단계로
      } else setError(t('interests.error'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen testID="screen-interests" title={t('interests.title')} contentStyle={styles.body} footer={<Button testID="interests-finish" label={t('interests.finish')} fullWidth disabled={!v.ok} loading={busy} onPress={() => void finish()} />}>
      <TopBar onBack={() => router.back()} />
      <StepBar step={2} />
      <Text variant="body" color="inkMuted">{t('interests.body')}</Text>
      <View style={styles.chips} testID="interest-chips">
        {INTEREST_IDS.map((id) => (
          <Chip key={id} testID={`interest-${id}`} label={t(interestKey(id))} selected={interests.includes(id)} onPress={() => setInterests((l) => toggle(l, id))} />
        ))}
      </View>
      <Text variant="caption" color={v.ok ? 'successText' : 'inkMuted'} testID="interest-count">{t('interests.count', { n: v.count })}</Text>

      <View style={styles.group}>
        <Text variant="callout" weight={800}>{t('interests.teach')}</Text>
        <Text variant="caption" color="inkMuted">{t('interests.teachOptional')}</Text>
        <View style={styles.chips}>
          {TEACH_IDS.map((id) => (
            <Chip key={id} testID={`teach-${id}`} label={t(teachKey(id))} selected={teach.includes(id)} onPress={() => setTeach((l) => toggle(l, id))} />
          ))}
        </View>
      </View>

      {error ? <Text variant="caption" color="dangerText" accessibilityRole="alert" testID="interests-error">{error}</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { gap: space[5] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  group: { gap: space[2] },
});
