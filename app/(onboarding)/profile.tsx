import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ageBandOf, validateBirthDate, validateProfileStep1, type Gender } from '@/core/onboarding';
import { defaultNativeLanguage, learningLanguageFor, validateNickname } from '@/core/profile';
import { LEVELS } from '@/core/constants';
import type { Country, Language } from '@/core/types';
import { LangToggle } from '@/features/auth/LangToggle';
import { useSession } from '@/features/auth/session';
import type { TKey } from '@/i18n';
import { kstDate } from '@/lib/time';
import { useAsync } from '@/lib/useAsync';
import { Button } from '@/ui/Button';
import { Chip } from '@/ui/Chip';
import { DateWheel } from '@/ui/DateWheel';
import { Screen } from '@/ui/Screen';
import { Text } from '@/ui/Text';
import { TextField } from '@/ui/TextField';
import { TopBar } from '@/ui/TopBar';
import { StepBar } from '@/features/auth/StepBar';
import { useTheme } from '@/ui/theme';
import { radius, space } from '@/ui/tokens';

const GENDERS: Gender[] = ['male', 'female', 'undisclosed'];
const COUNTRIES: Country[] = ['KR', 'JP'];
const LANGS: Language[] = ['ko', 'ja'];

type NickState = 'idle' | 'checking' | 'ok' | 'taken' | 'error';

/** A-01 · A-02 프로필 1단계. 생년월일은 휠로만 입력하고, 화면에는 계산된 연령대만 보여 준다. 배우는 언어는 모국어의 반대로 자동(읽기 전용). */
export default function ProfileStep1() {
  const { t, locale, c } = useTheme();
  const router = useRouter();
  const { api, draft, setDraft, signOut } = useSession();
  const d = draft.step1;
  const now = new Date();
  const thisYear = Number(kstDate(now).slice(0, 4));

  const [nickname, setNickname] = useState(d?.nickname ?? '');
  const [y, setY] = useState<number | null>(d?.birthDate ? Number(d.birthDate.slice(0, 4)) : null);
  const [m, setM] = useState<number | null>(d?.birthDate ? Number(d.birthDate.slice(5, 7)) : null);
  const [day, setDay] = useState<number | null>(d?.birthDate ? Number(d.birthDate.slice(8, 10)) : null);
  const [gender, setGender] = useState<Gender | null>(d?.gender ?? null);
  const [country, setCountry] = useState<Country | null>(d?.country ?? null);
  const [native, setNative] = useState<Language | null>(d?.nativeLanguage ?? null);
  const [level, setLevel] = useState<string | null>(d?.level ?? null);
  const [settled, setSettled] = useState(nickname);
  const [tried, setTried] = useState(false);

  const birthDate = y && m && day ? `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}` : '';
  const birth = birthDate ? validateBirthDate(birthDate, now) : null;
  const band = birthDate ? ageBandOf(birthDate, now) : null;

  // 닉네임: 입력이 잠깐 멈추면(350ms) 형식이 맞는 것만 중복 확인 (대소문자 무시는 서버가 판정, C10).
  useEffect(() => {
    const id = setTimeout(() => setSettled(nickname), 350);
    return () => clearTimeout(id);
  }, [nickname]);
  const formatOk = validateNickname(nickname).ok;
  const check = useAsync(() => (validateNickname(settled).ok ? api.isNicknameTaken(settled) : Promise.resolve(null)), [settled]);
  const nick: NickState = !formatOk ? 'idle' : settled !== nickname || check.loading ? 'checking' : check.failed ? 'error' : check.data ? 'taken' : 'ok';

  const result = validateProfileStep1({ nickname, birthDate, gender, country, nativeLanguage: native, level, nicknameTaken: nick === 'taken' }, now);
  const canNext = result.ok && nick === 'ok';
  const nickFormat = nickname.length > 0 ? validateNickname(nickname) : null;
  const nickError = nickFormat && !nickFormat.ok ? t(`profile.nick.${nickFormat.reason}` as TKey) : nick === 'taken' ? t('profile.nick.taken') : undefined;

  const pickCountry = (cn: Country) => {
    setCountry(cn);
    if (native === null) setNative(defaultNativeLanguage(cn));   // 기본값만 — 모국어는 바꿀 수 있다 (C9)
  };

  const next = () => {
    setTried(true);
    if (!canNext || !gender || !country || !native || !level) return;
    setDraft({ step1: { nickname, birthDate, gender, country, nativeLanguage: native, level, uiLanguage: locale } });
    router.push('/interests');
  };

  const learning = native ? learningLanguageFor(native) : null;

  return (
    <Screen testID="screen-profile" title={t('profile.hello')} contentStyle={styles.body} footer={<Button testID="profile-next" label={t('profile.next')} fullWidth disabled={!canNext} onPress={next} />}>
      <TopBar onBack={() => void signOut()} right={<LangToggle />} />
      <StepBar step={1} />

      <TextField
        testID="nickname-input"
        label={t('profile.nickname')}
        placeholder={t('profile.nicknamePlaceholder')}
        value={nickname}
        onChangeText={setNickname}
        autoCapitalize="none"
        maxLength={24}
        hint={nick === 'checking' ? t('profile.nicknameChecking') : t('profile.nicknameHint')}
        success={nick === 'ok' ? t('profile.nicknameOk') : undefined}
        error={nickError}
      />

      <Group label={t('profile.birth')}>
        <DateWheel
          testID="birth-wheel"
          year={y}
          month={m}
          day={day}
          maxYear={thisYear}
          minYear={thisYear - 100}
          labels={{ year: (n) => t('wheel.year', { n }), month: (n) => t('wheel.month', { n }), day: (n) => t('wheel.day', { n }) }}
          onChange={(v) => {
            setY(v.year);
            setM(v.month);
            setDay(v.day);
          }}
        />
        {birth && !birth.ok && birth.reason === 'too_young' ? (
          <Text testID="birth-too-young" variant="callout" color="dangerText" accessibilityRole="alert">
            {t('profile.birthTooYoung')}
          </Text>
        ) : band ? (
          <Text testID="birth-band" variant="caption" color="successText">
            {t('profile.birthBand', { band: t(`profile.band.${band}` as TKey) })}
          </Text>
        ) : tried && !birthDate ? (
          <Text variant="caption" color="dangerText">{t('profile.birthInvalid')}</Text>
        ) : null}
        <Text variant="caption" color="inkMuted">{t('profile.birthPrivacy')}</Text>
      </Group>

      <Group label={t('profile.gender')}>
        <View style={styles.chips}>
          {GENDERS.map((g) => (
            <Chip key={g} testID={`gender-${g}`} label={t(`profile.gender.${g}` as TKey)} selected={gender === g} onPress={() => setGender(g)} />
          ))}
        </View>
      </Group>

      <Group label={t('profile.country')}>
        <View style={styles.chips}>
          {COUNTRIES.map((cn) => (
            <Chip key={cn} testID={`country-${cn}`} label={t(`profile.country.${cn}` as TKey)} selected={country === cn} onPress={() => pickCountry(cn)} />
          ))}
        </View>
      </Group>

      <Group label={t('profile.native')}>
        <View style={styles.chips}>
          {LANGS.map((l) => (
            <Chip key={l} testID={`native-${l}`} label={t(`lang.${l}` as TKey)} selected={native === l} onPress={() => setNative(l)} />
          ))}
        </View>
      </Group>

      <Group label={t('profile.learning')}>
        <View testID="learning-readonly" style={[styles.readonly, { backgroundColor: c.surfaceSunken, borderColor: c.line }]} accessible accessibilityLabel={`${t('profile.learning')}: ${learning ? t(`lang.${learning}` as TKey) : '-'}`}>
          <Text variant="callout" color={learning ? 'ink' : 'inkMuted'}>{learning ? t(`lang.${learning}` as TKey) : '—'}</Text>
        </View>
        <Text variant="caption" color="inkMuted">{t('profile.learningNote')}</Text>
      </Group>

      <Group label={t('profile.level')}>
        <View style={styles.chips}>
          {LEVELS.map((lv) => (
            <Chip key={lv} testID={`level-${lv}`} label={t(`profile.level.${lv}` as TKey)} selected={level === lv} onPress={() => setLevel(lv)} />
          ))}
        </View>
      </Group>

    </Screen>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.group}>
      <Text variant="callout" weight={800}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: space[6] },
  group: { gap: space[2] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  readonly: { alignSelf: 'flex-start', minHeight: 36, paddingHorizontal: space[4], borderRadius: radius.pill, borderWidth: 1, justifyContent: 'center' },
});
