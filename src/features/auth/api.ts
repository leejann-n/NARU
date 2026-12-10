// 앱이 서버와 나누는 모든 가입 · 프로필 · 동의 · 설정 호출의 한 통로.
// 구현은 둘: supabaseApi(실서버) · mockApi(개발 · E2E 전용, 프로덕션 번들에서는 제외 — ADR-020).
import type { Country, Language } from '@/core/types';
import type { Gender } from '@/core/onboarding';

export type Provider = 'apple' | 'google';

export type AuthErrorCode =
  | 'invalid_credentials' | 'email_not_confirmed' | 'email_taken' | 'weak_password' | 'invalid_email'
  | 'banned_identity' | 'identity_unavailable' | 'provider_unavailable' | 'network' | 'unknown';

export class AuthError extends Error {
  constructor(public readonly code: AuthErrorCode, message?: string) {
    super(message ?? code);
    this.name = 'AuthError';
  }
}

export interface AuthUser {
  id: string;
  email: string | null;
  emailVerified: boolean;
}

export interface MyProfile {
  id: string;
  nickname: string;
  country: 'kr' | 'jp';
  native_language: Language;
  learning_language: Language;
  level: string;
  interests: string[];
  can_teach: string[];
  ui_language: Language;
  theme: 'system' | 'light' | 'dark';
  hide_from_league: boolean;
  status: 'active' | 'restricted' | 'suspended' | 'banned';
  suspended_until: string | null;
  /** 본인에게만 오는 계산된 연령 그룹 (생년월일은 오지 않는다) */
  cohort?: 'minor' | 'adult';
  /** 본인 연령대(10대 · 20대 · 30대 · 40대 이상) — 생년월일 자체는 오지 않는다 */
  age_band?: 'teens' | '20s' | '30s' | '40plus';
}

export interface ConsentItem {
  kind: string;
  version: number;
  granted_at: string;
  withdrawn_at: string | null;
}

export interface LegalDoc {
  kind: string;
  version: number;
  lang: Language;
  body_md: string;
}

export interface ConsentChoice {
  kind: string;
  version: number;
}

export interface CompleteProfileInput {
  nickname: string;
  country: Country;
  nativeLanguage: Language;
  level: string;
  interests: string[];
  canTeach: string[];
  birthDate: string;
  gender: Gender;
  uiLanguage: Language;
  consents: ConsentChoice[];
}

export type SettingsPatch = Partial<{
  theme: 'system' | 'light' | 'dark';
  ui_language: Language;
  native_language: Language;
  level: string;
  hide_from_league: boolean;
  interests: string[];
  can_teach: string[];
}>;

export type DemoSection = 'home' | 'learn' | 'exchange' | 'league' | 'my';

/** 모의 서버 전용 데모 도구 (설정 맨 아래). 실서버 구현에는 없다. */
export interface DemoTools {
  switchAccount(key: 'kr_adult' | 'jp_adult' | 'kr_minor' | 'admin'): Promise<void>;
  reset(): Promise<void>;
}

export interface AppApi {
  readonly demoTools?: DemoTools;
  readonly kind: 'supabase' | 'mock';
  getUser(): Promise<AuthUser | null>;
  onAuthChange(cb: () => void): () => void;
  signUpEmail(email: string, password: string): Promise<{ needsVerification: boolean }>;
  signInEmail(email: string, password: string): Promise<void>;
  resetPassword(email: string): Promise<void>;
  signInProvider(provider: Provider): Promise<void>;
  signOut(): Promise<void>;

  myProfile(): Promise<MyProfile | null>;
  isNicknameTaken(nickname: string): Promise<boolean>;
  completeProfile(input: CompleteProfileInput): Promise<void>;
  updateSettings(patch: SettingsPatch): Promise<MyProfile>;

  listConsents(): Promise<ConsentItem[]>;
  currentLegalVersions(): Promise<Record<string, number>>;
  legalDocument(kind: string, lang: Language): Promise<LegalDoc | null>;
  recordConsent(kind: string, version: number): Promise<void>;
  /** 음성 동의 철회는 녹음 처리를 반드시 고른다: 'delete'(모두 삭제) · 'keep_private'(본인만 재생, 새 평가 없음). */
  withdrawConsent(kind: string, recordings?: 'delete' | 'keep_private'): Promise<void>;
  exportMyData(): Promise<unknown>;
  /** S-04 계정 삭제: 음성 삭제 · 증거 보관 예외 · 계정 삭제(서버는 Edge Function delete-account). */
  deleteMyAccount(): Promise<void>;

  /** 로그인 · 동의 없이 부를 수 있는 유일한 조회 (A-09). 쓰기 없음. */
  demoBrowse(section: DemoSection): Promise<Record<string, unknown>>;
}
