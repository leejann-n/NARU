import { Platform } from 'react-native';
import type { Language } from '@/core/types';
import { getSupabase, naruErrorCode } from '@/lib/supabase';
import type { Json } from '@/lib/database.types';
import {
  AuthError, type AppApi, type AuthUser, type CompleteProfileInput, type ConsentItem, type DemoSection, type LegalDoc, type MyProfile, type Provider, type SettingsPatch,
} from './api';

function toUser(u: { id: string; email?: string | null; email_confirmed_at?: string | null; app_metadata?: { provider?: string } } | null | undefined): AuthUser | null {
  if (!u) return null;
  const social = u.app_metadata?.provider !== undefined && u.app_metadata.provider !== 'email';
  return { id: u.id, email: u.email ?? null, emailVerified: social || !!u.email_confirmed_at };
}

/** 서버 오류 코드(naru:*) · Supabase Auth 오류 → AuthError / 일반 Error */
function fail(error: { message?: string; code?: string } | null): never {
  const msg = error?.message ?? '';
  const naru = naruErrorCode(error);
  if (naru === 'banned_identity') throw new AuthError('banned_identity');
  if (naru === 'identity_unavailable') throw new AuthError('identity_unavailable');
  if (/invalid login credentials/i.test(msg)) throw new AuthError('invalid_credentials');
  if (/email not confirmed/i.test(msg)) throw new AuthError('email_not_confirmed');
  if (/already registered|already been registered/i.test(msg)) throw new AuthError('email_taken');
  if (/password/i.test(msg) && /(weak|least|short)/i.test(msg)) throw new AuthError('weak_password');
  if (/fetch|network/i.test(msg)) throw new AuthError('network');
  throw naru ? new Error(`naru:${naru}`) : new AuthError('unknown', msg);
}

export const supabaseApi: AppApi = {
  kind: 'supabase',

  async getUser() {
    const { data } = await getSupabase().auth.getSession();
    return toUser(data.session?.user);
  },
  onAuthChange(cb) {
    const { data } = getSupabase().auth.onAuthStateChange(() => cb());
    return () => data.subscription.unsubscribe();
  },
  async signUpEmail(email, password) {
    const { data, error } = await getSupabase().auth.signUp({ email, password });
    if (error) fail(error);
    // 이메일 인증을 켜 두면 세션이 없다 → 인증 메일 안내. 이미 가입된 이메일은 identities가 비어 온다.
    if (data.user && (data.user.identities?.length ?? 1) === 0) throw new AuthError('email_taken');
    return { needsVerification: !data.session };
  },
  async signInEmail(email, password) {
    const { error } = await getSupabase().auth.signInWithPassword({ email, password });
    if (error) fail(error);
  },
  async resetPassword(email) {
    const { error } = await getSupabase().auth.resetPasswordForEmail(email);
    if (error) fail(error);
  },
  async signInProvider(provider: Provider) {
    // 웹은 OAuth 리디렉션. 앱의 네이티브 로그인(Apple · Google)은 EXT-02 · EXT-03 키가 생기면 연결한다 (ADR-020).
    if (Platform.OS !== 'web') throw new AuthError('provider_unavailable');
    const { error } = await getSupabase().auth.signInWithOAuth({ provider, options: { redirectTo: typeof window === 'undefined' ? undefined : window.location.origin } });
    if (error) fail(error);
  },
  async signOut() {
    await getSupabase().auth.signOut();
  },

  async myProfile() {
    const { data, error } = await getSupabase().rpc('my_profile');
    if (error) {
      if (naruErrorCode(error) === 'account_not_active') return null;   // 아직 프로필이 없다
      fail(error);
    }
    return (data as unknown as MyProfile | null) ?? null;
  },
  async isNicknameTaken(nickname) {
    const { data, error } = await getSupabase().rpc('is_nickname_taken', { p_nickname: nickname });
    if (error) fail(error);
    return data === true;
  },
  async completeProfile(i: CompleteProfileInput) {
    const { error } = await getSupabase().rpc('complete_profile', {
      p_nickname: i.nickname, p_country: i.country.toLowerCase(), p_native_language: i.nativeLanguage, p_level: i.level,
      p_interests: i.interests, p_can_teach: i.canTeach, p_birth_date: i.birthDate, p_gender: i.gender, p_ui_language: i.uiLanguage,
      p_consents: i.consents as unknown as Json,
    });
    if (error) fail(error);
  },
  async updateSettings(patch: SettingsPatch) {
    const { data, error } = await getSupabase().rpc('update_my_settings', { p_patch: patch });
    if (error) fail(error);
    return data as unknown as MyProfile;
  },

  async listConsents() {
    const { data, error } = await getSupabase().from('consents').select('kind, version, granted_at, withdrawn_at').order('granted_at', { ascending: false });
    if (error) fail(error);
    return (data ?? []) as ConsentItem[];
  },
  async currentLegalVersions() {
    const { data, error } = await getSupabase().from('legal_documents').select('kind, version');
    if (error) fail(error);
    const out: Record<string, number> = {};
    for (const r of data ?? []) out[r.kind] = Math.max(out[r.kind] ?? 0, r.version);
    return out;
  },
  async legalDocument(kind: string, lang: Language) {
    const { data, error } = await getSupabase().from('legal_documents').select('kind, version, lang, body_md').eq('kind', kind).eq('lang', lang).order('version', { ascending: false }).limit(1);
    if (error) fail(error);
    return ((data ?? [])[0] as LegalDoc | undefined) ?? null;
  },
  async recordConsent(kind, version) {
    const { error } = await getSupabase().rpc('record_consent', { p_kind: kind, p_version: version });
    if (error) fail(error);
  },
  async withdrawConsent(kind, recordings) {
    const { data, error } = await getSupabase().rpc('withdraw_consent', { p_kind: kind, p_recordings: recordings });
    // 'delete'면 서버가 DB 행을 지우고 파일 경로를 돌려준다 → Storage에서 파일을 지운다(recordings_delete_own).
    const paths = (data as { deleted_paths?: string[] } | null)?.deleted_paths ?? [];
    if (!error && paths.length) await getSupabase().storage.from('recordings').remove(paths);
    if (error) fail(error);
  },
  async deleteMyAccount() {
    const { error } = await getSupabase().functions.invoke('delete-account', { body: {} });
    if (error) fail(error);
    await getSupabase().auth.signOut();
  },
  async exportMyData() {
    const { data, error } = await getSupabase().rpc('export_my_data');
    if (error) fail(error);
    return data;
  },

  async demoBrowse(section: DemoSection) {
    const { data, error } = await getSupabase().rpc('demo_browse', { p_section: section });
    if (error) fail(error);
    return (data ?? {}) as Record<string, unknown>;
  },
};
