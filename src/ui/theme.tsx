import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform, useColorScheme } from 'react-native';
import * as Font from 'expo-font';
import { getLocales } from 'expo-localization';
import { pickLocale, translate, type TKey, type TParams } from '@/i18n';
import { getItem, setItem } from '@/lib/storage';
import { FONT_FILES } from './fontFiles';
import { fontFamily, palettes, resolveTheme, type FontWeight, type Palette, type ThemeMode, type ThemeName, type UiLocale } from './tokens';

const KEY_THEME = 'naru.theme';
const KEY_LOCALE = 'naru.locale';

interface ThemeValue {
  c: Palette;
  name: ThemeName;
  mode: ThemeMode;
  setMode: (m: ThemeMode) => void;
  locale: UiLocale;
  setLocale: (l: UiLocale) => void;
  t: (key: TKey, params?: TParams) => string;
  /** 글꼴 이름. lang을 주면 그 언어 글꼴(예: 한국어 앱 안의 일본어 문장 → ja). */
  font: (weight: FontWeight, lang?: UiLocale) => string;
}

const Ctx = createContext<ThemeValue | null>(null);

const isMode = (v: string | null): v is ThemeMode => v === 'light' || v === 'dark' || v === 'system';
const isLocale = (v: string | null): v is UiLocale => v === 'ko' || v === 'ja';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');
  const [locale, setLocaleState] = useState<UiLocale>(() => pickLocale(getLocales()[0]?.languageCode));
  const [hydrated, setHydrated] = useState(false);
  const [fontsFor, setFontsFor] = useState<UiLocale | null>(null);

  // 저장된 테마 · 언어 복원 (없으면 시스템 테마 · 기기 언어).
  useEffect(() => {
    let alive = true;
    (async () => {
      const [m, l] = await Promise.all([getItem(KEY_THEME), getItem(KEY_LOCALE)]);
      if (!alive) return;
      if (isMode(m)) setModeState(m);
      if (isLocale(l)) setLocaleState(l);
      setHydrated(true);
    })();
    return () => {
      alive = false;
    };
  }, []);

  // 현재 언어의 글꼴만 불러온다 (일본어는 Pretendard JP).
  useEffect(() => {
    if (!hydrated) return;
    let alive = true;
    // 현재 언어 글꼴을 먼저(화면 표시), 나머지 언어 글꼴은 뒤에서 불러온다 — 한국어 앱의 일본어 문장(오늘의 한 문장)에 필요.
    const other: UiLocale = locale === 'ko' ? 'ja' : 'ko';
    Font.loadAsync(FONT_FILES[locale])
      .catch(() => {})
      .finally(() => {
        if (alive) setFontsFor(locale);
        Font.loadAsync(FONT_FILES[other]).catch(() => {});
      });
    return () => {
      alive = false;
    };
  }, [hydrated, locale]);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.documentElement.lang = locale;
  }, [locale]);

  const setMode = useCallback((m: ThemeMode) => {
    setModeState(m);
    void setItem(KEY_THEME, m);
  }, []);
  const setLocale = useCallback((l: UiLocale) => {
    setLocaleState(l);
    void setItem(KEY_LOCALE, l);
  }, []);

  const name = resolveTheme(mode, system === 'dark' ? 'dark' : system === 'light' ? 'light' : null);

  const value = useMemo<ThemeValue>(
    () => ({
      c: palettes[name],
      name,
      mode,
      setMode,
      locale,
      setLocale,
      t: (key, params) => translate(locale, key, params),
      font: (w, lang) => fontFamily(lang ?? locale, w),
    }),
    [name, mode, locale, setMode, setLocale],
  );

  // 첫 화면만 글꼴을 기다린다. 언어를 바꿀 때 트리를 내리면 내비게이션 상태가 초기화되므로 그대로 둔다.
  if (!hydrated || fontsFor === null) return null;
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme(): ThemeValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useTheme는 ThemeProvider 안에서만 쓴다.');
  return v;
}
