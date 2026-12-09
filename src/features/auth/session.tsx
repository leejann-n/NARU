import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { canSignUp, consentsNeedingReconsent, type ConsentRecord } from '@/core/consent';
import { cohortOf } from '@/core/cohort';
import { nextRoute, type EntryRoute, type Step1Input } from '@/core/onboarding';
import { getItem, setItem } from '@/lib/storage';
import { useTheme } from '@/ui/theme';
import type { AppApi, AuthUser, CompleteProfileInput, ConsentChoice, MyProfile } from './api';
import { getApi } from './index';

const KEY_MINOR_NOTICE = 'naru.minorNotice.pending';

/** 가입 중간 상태(기기 메모리에만 — 서버에는 프로필을 만들 때 한 번에 보낸다). */
export interface SignupDraft {
  consents: ConsentChoice[];
  step1: (Omit<Step1Input, 'nicknameTaken'> & { uiLanguage: 'ko' | 'ja' }) | null;
}

interface SessionValue {
  api: AppApi;
  loading: boolean;
  mode: 'none' | 'demo' | 'user';
  user: AuthUser | null;
  profile: MyProfile | null;
  route: EntryRoute;
  reconsentNeeded: string[];
  draft: SignupDraft;
  setDraft: (patch: Partial<SignupDraft>) => void;
  refresh: () => Promise<void>;
  enterDemo: () => void;
  signOut: () => Promise<void>;
  completeProfile: (input: CompleteProfileInput) => Promise<void>;
  minorNoticePending: boolean;
  dismissMinorNotice: () => void;
}

const Ctx = createContext<SessionValue | null>(null);
const EMPTY_DRAFT: SignupDraft = { consents: [], step1: null };

export function SessionProvider({ children }: { children: ReactNode }) {
  const api = useMemo(() => getApi(), []);
  const { setMode, setLocale } = useTheme();
  const [loading, setLoading] = useState(true);
  const [demo, setDemo] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<MyProfile | null>(null);
  const [reconsentNeeded, setReconsentNeeded] = useState<string[]>([]);
  const [draft, setDraftState] = useState<SignupDraft>(EMPTY_DRAFT);
  const [minorNoticePending, setMinorNoticePending] = useState(false);
  const appliedFor = useRef<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const u = await api.getUser();
      setUser(u);
      if (!u) {
        setProfile(null);
        setReconsentNeeded([]);
        appliedFor.current = null;
        return;
      }
      const p = await api.myProfile();
      setProfile(p);
      if (p) {
        // 처음 불러올 때만 서버에 저장된 테마 · 언어를 이 기기에 적용한다.
        if (appliedFor.current !== u.id) {
          appliedFor.current = u.id;
          setMode(p.theme);
          setLocale(p.ui_language);
        }
        const [records, versions] = await Promise.all([api.listConsents(), api.currentLegalVersions()]);
        const recs: ConsentRecord[] = records.map((r) => ({ type: r.kind, version: String(r.version), agreedAt: r.granted_at, withdrawnAt: r.withdrawn_at }));
        const current = Object.fromEntries(Object.entries(versions).map(([k, v]) => [k, String(v)]));
        setReconsentNeeded(consentsNeedingReconsent(recs, current));
      }
    } catch {
      // 네트워크 · 서버 오류: 로그아웃 상태로 보여 주되 로그인 화면에서 다시 시도할 수 있다.
      setUser(null);
      setProfile(null);
    }
  }, [api, setLocale, setMode]);

  useEffect(() => {
    let alive = true;
    (async () => {
      await refresh();
      const pending = await getItem(KEY_MINOR_NOTICE);
      if (alive) {
        setMinorNoticePending(pending === '1');
        setLoading(false);
      }
    })();
    const off = api.onAuthChange(() => void refresh());
    return () => {
      alive = false;
      off();
    };
  }, [api, refresh]);

  const value = useMemo<SessionValue>(() => {
    const mode: SessionValue['mode'] = demo ? 'demo' : user ? 'user' : 'none';
    const draftComplete = canSignUp(
      draft.consents.map((c) => ({ type: c.kind, version: String(c.version), agreedAt: '', withdrawnAt: null })),
    );
    const route = nextRoute({
      session: mode,
      emailVerified: user?.emailVerified ?? false,
      hasProfile: profile !== null,
      status: profile?.status ?? 'active',
      draftConsentsComplete: draftComplete,
      reconsentNeeded,
    });
    return {
      api, loading, mode, user, profile, route, reconsentNeeded, draft,
      setDraft: (patch) => setDraftState((d) => ({ ...d, ...patch })),
      refresh,
      enterDemo: () => setDemo(true),
      signOut: async () => {
        setDemo(false);
        setDraftState(EMPTY_DRAFT);
        await api.signOut();
        await refresh();
      },
      completeProfile: async (input) => {
        await api.completeProfile(input);
        // A-08: 미성년 그룹이면 홈에서 안내 시트를 딱 한 번 보여 준다 (화면용 계산 — 판정은 서버).
        if (cohortOf(input.birthDate, new Date()) === 'minor') {
          await setItem(KEY_MINOR_NOTICE, '1');
          setMinorNoticePending(true);
        }
        setDraftState(EMPTY_DRAFT);
        await refresh();
      },
      minorNoticePending,
      dismissMinorNotice: () => {
        setMinorNoticePending(false);
        void setItem(KEY_MINOR_NOTICE, '0');
      },
    };
  }, [api, loading, demo, user, profile, reconsentNeeded, draft, refresh, minorNoticePending]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession(): SessionValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSession은 SessionProvider 안에서만 쓴다.');
  return v;
}

