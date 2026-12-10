// 개발 · E2E 전용 모의 서버 (ADR-020). EXPO_PUBLIC_NARU_MOCK=1 로 빌드했을 때만 번들에 들어간다.
// 서버 규칙을 흉내 내되 단순하다: 진짜 규칙은 서버(RPC)가 최종 판정하고, 여기는 화면 흐름 · E2E 확인용이다.
import type { Language } from '@/core/types';
import { getItem, setItem } from '@/lib/storage';
import { LEGAL_DOCS } from '@/features/consent/legalDocs';
import { ageBandOf } from '@/core/answers';
import { cohortOf } from '@/core/cohort';
import { DEMO_ACCOUNTS } from '@/features/world/seed';
import { loadWorld, resetWorld } from '@/features/world/store';
import { deleteAllRecordings, makeRecordingsPrivate } from '@/features/world/recordings';
import { purgeAccount, setAccountBridge } from '@/features/world/safety';
import {
  AuthError, type AppApi, type AuthUser, type CompleteProfileInput, type ConsentItem, type DemoSection, type MyProfile, type Provider, type SettingsPatch,
} from './api';

const KEY = 'naru.mock.db';

interface MockUser { id: string; email: string | null; password: string | null; verified: boolean; providers: string[] }
interface MockDb {
  users: MockUser[];
  profiles: Record<string, MyProfile & { birth_date: string; gender: string }>;
  consents: Record<string, ConsentItem[]>;
  sessionUserId: string | null;
  /** 영구 정지된 이메일(재가입 차단 — 서버는 해시로 보관) */
  bannedEmails?: string[];
  /** 구 버전 약관으로 동의했다고 가정하기 위한 시험용 값 */
  legalVersionBump?: Record<string, number>;
}

const RESERVED_NICKNAMES = ['naru_staff', 'dongi', 'tanaka'];
let db: MockDb | null = null;
const listeners = new Set<() => void>();

/** E2E에서 "서버에 무엇이 갔는지" 확인하는 호출 기록. 로컬 세션 확인(getUser 등)은 기록하지 않는다. */
const calls: string[] = [];
(globalThis as { __naruMockCalls?: string[] }).__naruMockCalls = calls;
const log = (name: string) => void calls.push(name);

const REQUIRED_CONSENTS = ['terms', 'privacy', 'overseas_transfer', 'age14'];

/** 데모 계정 4개(한국 성인 · 일본 성인 · 한국 미성년 · 관리자)를 항상 갖춘다. 비밀번호는 demo1234. */
function ensureDemoAccounts(d: MockDb): void {
  for (const a of DEMO_ACCOUNTS) {
    if (d.users.some((u) => u.id === a.id)) continue;
    d.users.push({ id: a.id, email: a.email, password: 'demo1234', verified: true, providers: ['email'] });
    d.profiles[a.id] = {
      id: a.id, nickname: a.nickname, country: a.country, native_language: a.native, learning_language: a.native === 'ko' ? 'ja' : 'ko',
      level: a.level, interests: a.interests, can_teach: [], ui_language: a.native, theme: 'system', hide_from_league: false,
      status: 'active', suspended_until: null, birth_date: a.birth_date, gender: 'undisclosed', cohort: a.cohort,
    };
    d.consents[a.id] = REQUIRED_CONSENTS.map((kind) => ({ kind, version: 1, granted_at: '2026-12-01T00:00:00Z', withdrawn_at: null }));
  }
}

async function load(): Promise<MockDb> {
  if (db) return db;
  try {
    const raw = await getItem(KEY);
    db = raw ? (JSON.parse(raw) as MockDb) : { users: [], profiles: {}, consents: {}, sessionUserId: null };
  } catch {
    db = { users: [], profiles: {}, consents: {}, sessionUserId: null };
  }
  ensureDemoAccounts(db);
  return db;
}
async function save(): Promise<void> {
  if (db) await setItem(KEY, JSON.stringify(db));
  listeners.forEach((l) => l());
}

const uid = () => `mock-${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;

function userView(u: MockUser | undefined): AuthUser | null {
  return u ? { id: u.id, email: u.email, emailVerified: u.verified } : null;
}

async function me(): Promise<{ d: MockDb; user: MockUser | undefined }> {
  const d = await load();
  return { d, user: d.users.find((u) => u.id === d.sessionUserId) };
}

function latestVersions(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const l of LEGAL_DOCS) out[l.kind] = Math.max(out[l.kind] ?? 0, l.version);
  return out;
}

const DEMO: Record<DemoSection, Record<string, unknown>> = {
  home: {
    daily: [{ language: 'ja', text: 'お疲れさまです。', meaning_ko: '수고하셨습니다.', meaning_ja: 'お疲れさまです。', usage_note: '仕事の後などの挨拶' }],
    missions: [
      { id: 'demo-m1', category: 'cafe', situation_ko: '카페에서 주문하기', situation_ja: 'カフェで注文する' },
      { id: 'demo-m2', category: 'travel', situation_ko: '길 묻기', situation_ja: '道をたずねる' },
    ],
  },
  learn: { missions: [], slang: [] },
  exchange: { people: [{ nickname: 'サクラ', country: 'jp', native_language: 'ja', level: 'intermediate_plus', interests: ['music'], rp: 30 }], characters: [] },
  league: { board: [{ nickname: 'サクラ', country: 'jp', xp: 120, rank: 1 }] },
  my: { profile: { nickname: 'サクラ', country: 'jp', level: 'beginner', interests: [], rp: 0 }, tokens: 10, xp: 120 },
};

setAccountBridge({
  setStatus(id, status, until) {
    void load().then((d) => {
      const p = d.profiles[id];
      if (p) { p.status = status; p.suspended_until = until; }
      return save();
    });
  },
  banIdentity(id) {
    void load().then((d) => {
      const e = d.users.find((u) => u.id === id)?.email?.toLowerCase();
      if (e) d.bannedEmails = [...(d.bannedEmails ?? []), e];
      return save();
    });
  },
  deleteAccount(id) {
    void load().then((d) => {
      d.users = d.users.filter((u) => u.id !== id);
      delete d.profiles[id];
      delete d.consents[id];
      if (d.sessionUserId === id) d.sessionUserId = null;
      return save();
    });
  },
});

export const mockApi: AppApi = {
  kind: 'mock',

  demoTools: {
    async switchAccount(key) {
      const a = DEMO_ACCOUNTS.find((x) => x.key === key);
      const d = await load();
      if (!a) return;
      d.sessionUserId = a.id;
      await save();
    },
    async reset() {
      db = { users: [], profiles: {}, consents: {}, sessionUserId: null };
      ensureDemoAccounts(db);
      await save();
      await resetWorld();
    },
  },

  async getUser() {
    const { user } = await me();
    return userView(user);
  },
  onAuthChange(cb) {
    listeners.add(cb);
    return () => void listeners.delete(cb);
  },
  async signUpEmail(email, password) {
    log('sign_up');
    const d = await load();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new AuthError('invalid_email');
    if (d.users.some((u) => u.email?.toLowerCase() === email.toLowerCase())) throw new AuthError('email_taken');
    d.users.push({ id: uid(), email, password, verified: false, providers: ['email'] });
    await save();
    return { needsVerification: true };   // 실서버는 인증 메일. mock은 다음 로그인 때 인증된 것으로 본다.
  },
  async signInEmail(email, password) {
    log('sign_in');
    const d = await load();
    const u = d.users.find((x) => x.email?.toLowerCase() === email.toLowerCase());
    if (!u || u.password !== password) throw new AuthError('invalid_credentials');
    u.verified = true;
    d.sessionUserId = u.id;
    await save();
  },
  async resetPassword(email) {
    log('reset_password');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new AuthError('invalid_email');
  },
  async signInProvider(provider: Provider) {
    log(`sign_in_${provider}`);
    const d = await load();
    const email = `${provider}.user@mock.test`;
    let u = d.users.find((x) => x.email === email);
    if (!u) {
      u = { id: uid(), email, password: null, verified: true, providers: [provider] };
      d.users.push(u);
    }
    d.sessionUserId = u.id;
    await save();
  },
  async signOut() {
    log('sign_out');
    const d = await load();
    d.sessionUserId = null;
    await save();
  },

  async myProfile() {
    log('my_profile');
    const { d, user } = await me();
    const p = user ? d.profiles[user.id] : undefined;
    if (!p) return null;
    const { birth_date: _b, gender: _g, ...pub } = p;   // 생년월일 · 성별은 응답에 없다 (A-03)
    void _b; void _g;
    return { ...pub, cohort: pub.cohort ?? cohortOf(p.birth_date, new Date()), age_band: ageBandOf(p.birth_date, new Date()) };   // 구 저장본에는 cohort가 없다 → 생년월일로 계산
  },
  async isNicknameTaken(nickname) {
    log('is_nickname_taken');
    const d = await load();
    const k = nickname.toLowerCase();
    return RESERVED_NICKNAMES.includes(k) || Object.values(d.profiles).some((p) => p.nickname.toLowerCase() === k);
  },
  async completeProfile(i: CompleteProfileInput) {
    log('complete_profile');
    const { d, user } = await me();
    if (!user) throw new AuthError('unknown', 'not_authenticated');
    if (d.profiles[user.id]) throw new Error('naru:profile_exists');
    if (user.email?.toLowerCase().startsWith('banned') || d.bannedEmails?.includes(user.email?.toLowerCase() ?? '')) throw new AuthError('banned_identity');
    if (await mockApi.isNicknameTaken(i.nickname)) throw new Error('naru:nickname_taken');
    for (const k of ['terms', 'privacy', 'overseas_transfer', 'age14']) {
      if (!i.consents.some((c) => c.kind === k)) throw new Error('naru:consent_required');
    }
    const learning: Language = i.nativeLanguage === 'ko' ? 'ja' : 'ko';   // C9: 서버가 정한다
    d.profiles[user.id] = {
      id: user.id, nickname: i.nickname, country: i.country.toLowerCase() as 'kr' | 'jp', native_language: i.nativeLanguage, learning_language: learning,
      level: i.level, interests: i.interests, can_teach: i.canTeach, ui_language: i.uiLanguage, theme: 'system', hide_from_league: false,
      status: 'active', suspended_until: null, birth_date: i.birthDate, gender: i.gender, cohort: cohortOf(i.birthDate, new Date()),
    };
    d.consents[user.id] = i.consents.filter((c) => c.kind !== 'voice').map((c) => ({ kind: c.kind, version: c.version, granted_at: new Date().toISOString(), withdrawn_at: null }));
    await save();
  },
  async updateSettings(patch: SettingsPatch) {
    log('update_my_settings');
    const { d, user } = await me();
    const p = user ? d.profiles[user.id] : undefined;
    if (!user || !p) throw new Error('naru:account_not_active');
    const next = { ...p, ...patch } as typeof p;
    if (patch.native_language) next.learning_language = patch.native_language === 'ko' ? 'ja' : 'ko';
    d.profiles[user.id] = next;
    await save();
    const { birth_date: _b, gender: _g, ...pub } = next;
    void _b; void _g;
    return pub;
  },

  async listConsents() {
    log('list_consents');
    const { d, user } = await me();
    return user ? [...(d.consents[user.id] ?? [])] : [];
  },
  async currentLegalVersions() {
    log('legal_versions');
    const d = await load();
    const v = latestVersions();
    for (const [k, n] of Object.entries(d.legalVersionBump ?? {})) v[k] = n;
    return v;
  },
  async legalDocument(kind, lang) {
    log('legal_document');
    const found = LEGAL_DOCS.find((l) => l.kind === kind && l.lang === lang);
    return found ? { ...found } : null;
  },
  async recordConsent(kind, version) {
    log('record_consent');
    const { d, user } = await me();
    if (!user) throw new Error('naru:not_authenticated');
    const list = (d.consents[user.id] ??= []);
    for (const c of list) if (c.kind === kind && c.withdrawn_at === null && c.version !== version) c.withdrawn_at = new Date().toISOString();
    if (!list.some((c) => c.kind === kind && c.version === version && c.withdrawn_at === null)) {
      list.push({ kind, version, granted_at: new Date().toISOString(), withdrawn_at: null });
    }
    await save();
  },
  async withdrawConsent(kind, recordings) {
    log('withdraw_consent');
    const { d, user } = await me();
    if (!user) throw new Error('naru:not_authenticated');
    if (['terms', 'privacy', 'overseas_transfer', 'age14'].includes(kind)) throw new Error('naru:required_consent');
    if (kind === 'voice' && recordings !== 'delete' && recordings !== 'keep_private') throw new Error('naru:recordings_choice_required');
    for (const c of d.consents[user.id] ?? []) if (c.kind === kind && c.withdrawn_at === null) c.withdrawn_at = new Date().toISOString();
    if (kind === 'voice') {
      await loadWorld();   // 저장된 세상을 읽은 뒤에 바꾼다(빈 상태로 덮어쓰지 않도록)
      if (recordings === 'delete') deleteAllRecordings(user.id);
      else makeRecordingsPrivate(user.id);
    }
    await save();
  },
  async deleteMyAccount() {
    log('delete_my_account');
    const { user } = await me();
    if (!user) throw new Error('naru:not_authenticated');
    await loadWorld();
    purgeAccount(user.id);   // 음성 · 세상 기록 삭제 + 계정 삭제(영구 정지 이메일은 재가입 차단 목록에 남는다)
  },
  async exportMyData() {
    log('export_my_data');
    const { d, user } = await me();
    if (!user) throw new Error('naru:not_authenticated');
    return { profile: d.profiles[user.id] ?? null, consents: d.consents[user.id] ?? [] };
  },

  async demoBrowse(section: DemoSection) {
    log(`demo_browse:${section}`);
    return DEMO[section] ?? {};
  },
};
