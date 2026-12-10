// 안전 · 신고 · 제재(S-01 ~ S-08) 모의 세상. 규칙 판정은 src/core/moderation의 함수를 그대로 쓴다
// (reportSeverity · decideAutoAction · adminDecisionStatus · reporterRestriction). 서버의 submit_report · admin_decide RPC와 같은 규칙이고, 서버가 최종 판정이다.
import {
  ADMIN_DECISIONS, APPEAL_MAX_CHARS, REPORTER_RESTRICT_DAYS, REPORT_REASONS,
} from '@/core/constants';
import {
  adminDecisionStatus, decideAutoAction, reportSeverity, reporterRestriction, type AdminDecision, type Report, type ReportReason, type Severity,
} from '@/core/moderation';
import type { AccountStatus } from '@/core/types';
import { DEMO_ACCOUNTS } from './seed';
import { getWorld, notify, touchWorld } from './store';
import { blockUser } from './social';

export type ReportTarget = 'user' | 'message' | 'recording' | 'evaluation' | 'answer' | 'question' | 'slang';

export interface ReportRecord {
  id: string;
  reporterId: string;
  reporterName: string;
  targetType: ReportTarget;
  targetId: string;
  /** 신고당한 사람(계정 또는 데모 사람) */
  targetUserId: string;
  targetName: string;
  /** 신고 시점의 내용 사본(관리자가 본다) */
  snapshot: string;
  reason: ReportReason;
  detail: string;
  severity: Severity;
  createdAt: string;
  status: 'open' | 'resolved';
  decision?: AdminDecision;
  /** 이미 이 신고 때문에 숨겨진 내용인가 */
  hidden: boolean;
}
export interface ModAction {
  id: string;
  reportId: string;
  adminId: string;
  decision: AdminDecision;
  memo: string;
  targetUserId: string;
  at: string;
}
export interface Appeal {
  id: string;
  userId: string;
  text: string;
  at: string;
  status: 'open' | 'accepted' | 'rejected';
}
export interface AccountMark {
  status: AccountStatus;
  until: string | null;
  reason: ReportReason | null;
}
export interface SafetyData {
  reports: ReportRecord[];
  actions: ModAction[];
  appeals: Appeal[];
  /** 가려진 내용: key = `${type}:${id}` · by = 신고한 사람 id (중대 신고는 '*' = 모두에게) */
  hidden: { key: string; by: string }[];
  /** 계정 · 데모 사람의 제재 상태(없으면 active) */
  marks: Record<string, AccountMark>;
  /** 신고 기능 제한(M4): 사람 id → 풀리는 시각 */
  reporterBlocked: Record<string, string>;
}

/** 모의 계정 저장소와 이어 주는 다리 (mockApi가 등록). 프로덕션 번들에는 mockApi가 없어 비어 있다. */
export interface AccountBridge {
  setStatus(uid: string, status: AccountStatus, until: string | null): void;
  banIdentity(uid: string): void;
  deleteAccount(uid: string): void;
}
let bridge: AccountBridge | null = null;
export const setAccountBridge = (b: AccountBridge) => void (bridge = b);

const newId = () => `s-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const ago = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();

export function safety(): SafetyData {
  const w = getWorld();
  if (!w.safety) {
    // 처음 열 때: 관리자가 바로 볼 수 있게 신고 4건을 시드로 둔다(모두 데모 · 내용은 가짜).
    w.safety = {
      reports: [
        { id: 'r-seed-1', reporterId: 'p-haru', reporterName: '하루', targetType: 'message', targetId: 'seed-m1', targetUserId: 'x-adult-ja-3', targetName: 'そうた', snapshot: '(데모) 이 앱 말고 다른 곳에서 따로 만나요, 조건은 이야기해요.', reason: 'sex_solicitation', detail: '', severity: 'critical', createdAt: ago(2), status: 'open', hidden: true },
        { id: 'r-seed-2', reporterId: 'p-minji', reporterName: '민지', targetType: 'message', targetId: 'seed-m2', targetUserId: 'x-adult-ja-5', targetName: 'れん', snapshot: '(데모) 제 연락처는 비공개 채널에서 알려 드릴게요. 거기서 이야기해요.', reason: 'external_contact', detail: '', severity: 'normal', createdAt: ago(7), status: 'open', hidden: false },
        { id: 'r-seed-3', reporterId: 'p-sakura', reporterName: 'さくら', targetType: 'user', targetId: 'demo-kr-adult', targetUserId: 'demo-kr-adult', targetName: '지우', snapshot: '(데모) 같은 문장을 반복해서 보내는 사용자', reason: 'spam', detail: '같은 내용을 여러 번 보냈어요.', severity: 'low', createdAt: ago(20), status: 'open', hidden: false },
        { id: 'r-seed-4', reporterId: 'p-mio', reporterName: 'みお', targetType: 'answer', targetId: 'seed-a1', targetUserId: 'x-adult-ko-6', targetName: '태민', snapshot: '(데모) 상대를 비꼬는 듯한 말투의 답변', reason: 'harassment', detail: '', severity: 'normal', createdAt: ago(30), status: 'open', hidden: false },
      ],
      actions: [], appeals: [], hidden: [{ key: 'message:seed-m1', by: '*' }], marks: { 'x-adult-ja-3': { status: 'restricted', until: null, reason: 'sex_solicitation' } }, reporterBlocked: {},
    };
    touchWorld();
  }
  return w.safety;
}

export const isAdminUid = (uid: string): boolean => !!DEMO_ACCOUNTS.find((a) => a.id === uid)?.admin;

export function markOf(uid: string, rev = 0): AccountMark {
  void rev;
  return safety().marks[uid] ?? { status: 'active', until: null, reason: null };
}
/** 데모 사람이 정지 · 영구 정지면 목록 · 채팅에서 빠진다. */
export const isPersonOut = (id: string): boolean => ['suspended', 'banned'].includes(markOf(id).status);

export const contentKey = (type: ReportTarget, id: string) => `${type}:${id}`;
/** 내가 못 보는 내용인가(내가 신고했거나 중대 신고로 모두에게 가려짐). */
export function isHiddenFor(uid: string, type: ReportTarget, id: string, rev = 0): boolean {
  void rev;
  const k = contentKey(type, id);
  return safety().hidden.some((h) => h.key === k && (h.by === '*' || h.by === uid));
}

export function openReportCount(rev = 0): number {
  void rev;
  return safety().reports.filter((r) => r.status === 'open').length;
}
export function reasonsOf(severity: Severity): ReportReason[] {
  return (Object.keys(REPORT_REASONS) as ReportReason[]).filter((r) => REPORT_REASONS[r] === severity);
}

function setMark(uid: string, status: AccountStatus, until: string | null, reason: ReportReason | null): void {
  safety().marks[uid] = { status, until, reason };
  bridge?.setStatus(uid, status, until);
}

// ── S-01 · S-06 신고 ─────────────────────────────────────
export interface ReportInput {
  targetType: ReportTarget;
  targetId: string;
  targetUserId: string;
  targetName: string;
  snapshot: string;
  reason: ReportReason;
  detail?: string;
}
export type ReportResult = { ok: true; severity: Severity; blocked: boolean } | { ok: false; reason: 'self' | 'reporter_restricted' | 'invalid' };

export function submitReport(reporter: { id: string; nickname?: string }, input: ReportInput): ReportResult {
  const s = safety();
  if (!(input.reason in REPORT_REASONS)) return { ok: false, reason: 'invalid' };
  if (input.targetUserId === reporter.id) return { ok: false, reason: 'self' };
  const until = s.reporterBlocked[reporter.id];
  if (until && until > new Date().toISOString()) return { ok: false, reason: 'reporter_restricted' };
  const severity = reportSeverity(input.reason);
  const same = s.reports.find((r) => r.reporterId === reporter.id && r.targetType === input.targetType && r.targetId === input.targetId && r.reason === input.reason);
  if (!same) {
    s.reports.unshift({
      id: newId(), reporterId: reporter.id, reporterName: reporter.nickname ?? '', targetType: input.targetType, targetId: input.targetId,
      targetUserId: input.targetUserId, targetName: input.targetName, snapshot: input.snapshot.slice(0, 300), reason: input.reason,
      detail: (input.detail ?? '').slice(0, 500), severity, createdAt: new Date().toISOString(), status: 'open', hidden: false,
    });
  }
  // 자동 조치(M1~M3): 같은 신고자는 몇 번 해도 1명
  const open: Report[] = s.reports.filter((r) => r.targetUserId === input.targetUserId && r.status === 'open').map((r) => ({ reporterId: r.reporterId, reason: r.reason, createdAt: new Date(r.createdAt) }));
  const cur = markOf(input.targetUserId);
  const act = decideAutoAction(open, cur.status, new Date());
  if (act.status !== cur.status) {
    setMark(input.targetUserId, act.status, null, input.reason);
    notify(input.targetUserId, 'moderation_notice', {});   // 계정이 아닌 데모 사람은 받을 사람이 없어 그냥 쌓인다
  }
  const key = contentKey(input.targetType, input.targetId);
  const report = s.reports.find((r) => r.reporterId === reporter.id && r.targetType === input.targetType && r.targetId === input.targetId && r.reason === input.reason)!;
  // 신고한 내용은 신고자에게 바로 가려지고, 중대 신고는 모두에게 가려진다(M5: 사본은 신고에 남아 있다)
  if (input.targetType !== 'user' && !s.hidden.some((h) => h.key === key && h.by === reporter.id)) s.hidden.push({ key, by: reporter.id });
  if (act.hideContent && severity === 'critical' && input.targetType !== 'user') {
    if (!s.hidden.some((h) => h.key === key && h.by === '*')) s.hidden.push({ key, by: '*' });
    report.hidden = true;
  }
  // 신고한 사람과 신고당한 사람은 서로 보이지 않는다(자동 차단)
  blockUser(reporter.id, input.targetUserId);
  touchWorld();
  return { ok: true, severity, blocked: true };
}

// ── S-08 관리자 ──────────────────────────────────────────
export type DecideResult = { ok: true } | { ok: false; reason: 'not_admin' | 'not_found' | 'already' };

export function decideReport(adminId: string, reportId: string, decision: AdminDecision, memo: string): DecideResult {
  if (!isAdminUid(adminId)) return { ok: false, reason: 'not_admin' };
  if (!(ADMIN_DECISIONS as readonly string[]).includes(decision)) return { ok: false, reason: 'not_found' };
  const s = safety();
  const r = s.reports.find((x) => x.id === reportId);
  if (!r) return { ok: false, reason: 'not_found' };
  if (r.status !== 'open') return { ok: false, reason: 'already' };
  const eff = adminDecisionStatus(decision);
  const now = new Date();
  if (eff.status === 'active') {
    // 기각: 제한 해제 + 가렸던 내용 복원. 신고자의 허위 신고 횟수가 쌓이면 신고 기능을 제한한다(M4)
    if (markOf(r.targetUserId).status === 'restricted') setMark(r.targetUserId, 'active', null, null);
    s.hidden = s.hidden.filter((h) => !(h.by === '*' && h.key === contentKey(r.targetType, r.targetId)));
    const falseCount = s.actions.filter((a) => a.decision === 'dismiss' && s.reports.find((x) => x.id === a.reportId)?.reporterId === r.reporterId).length + 1;
    const lim = reporterRestriction(falseCount);
    if (lim) s.reporterBlocked[r.reporterId] = new Date(now.getTime() + REPORTER_RESTRICT_DAYS * 86_400_000).toISOString();
  } else if (eff.status) {
    const until = eff.days ? new Date(now.getTime() + eff.days * 86_400_000).toISOString() : null;
    setMark(r.targetUserId, eff.status, until, r.reason);
    if (eff.status === 'banned') bridge?.banIdentity(r.targetUserId);   // 재가입 차단
    notify(r.targetUserId, 'moderation_notice', {});
  } else {
    notify(r.targetUserId, 'moderation_notice', {});   // 경고: 알림 1회 + 기록만
  }
  r.status = 'resolved';
  r.decision = decision;
  if (eff.status === 'suspended' || eff.status === 'banned') {
    for (const o of s.reports) if (o.status === 'open' && o.targetUserId === r.targetUserId) { o.status = 'resolved'; o.decision = decision; }
  }
  s.actions.unshift({ id: newId(), reportId, adminId, decision, memo: memo.slice(0, 500), targetUserId: r.targetUserId, at: now.toISOString() });
  touchWorld();
  return { ok: true };
}

export function historyOf(targetUserId: string, rev = 0): ModAction[] {
  void rev;
  return safety().actions.filter((a) => a.targetUserId === targetUserId);
}

// ── S-07 이의 제기 ───────────────────────────────────────
export function appealOf(uid: string, rev = 0): Appeal | undefined {
  void rev;
  return safety().appeals.find((a) => a.userId === uid);
}
/** 이의 제기는 계정당 1회. */
export function submitAppeal(uid: string, text: string): { ok: true } | { ok: false; reason: 'already' | 'empty' | 'not_restricted' } {
  const s = safety();
  const body = Array.from(text.trim()).slice(0, APPEAL_MAX_CHARS).join('');
  if (!body) return { ok: false, reason: 'empty' };
  if (appealOf(uid)) return { ok: false, reason: 'already' };
  if (markOf(uid).status === 'active') return { ok: false, reason: 'not_restricted' };
  s.appeals.push({ id: newId(), userId: uid, text: body, at: new Date().toISOString(), status: 'open' });
  touchWorld();
  return { ok: true };
}
export function decideAppeal(adminId: string, appealId: string, accept: boolean): { ok: boolean } {
  if (!isAdminUid(adminId)) return { ok: false };
  const a = safety().appeals.find((x) => x.id === appealId);
  if (!a || a.status !== 'open') return { ok: false };
  a.status = accept ? 'accepted' : 'rejected';
  if (accept) setMark(a.userId, 'active', null, null);
  notify(a.userId, 'appeal_result', { result: accept ? 'accepted' : 'rejected' });
  touchWorld();
  return { ok: true };
}

/** S-04 계정 삭제 뒤: 이 사람의 흔적을 세상에서 지운다. 신고 · 증거 사본은 남는다(증거 보관 예외). */
export function purgeAccount(uid: string): void {
  const w = getWorld();
  delete w.users[uid];
  delete w.evaluated[uid];
  w.recordings = w.recordings.filter((r) => r.ownerId !== uid);
  const so = w.social;
  if (so) {
    so.friends = so.friends.filter((f) => f.a !== uid && f.b !== uid);
    so.requests = so.requests.filter((r) => r.from !== uid && r.to !== uid);
    so.messages = so.messages.filter((m) => m.from !== uid && !m.key.split('|').includes(uid));
    so.blocks = so.blocks.filter(([a, b]) => a !== uid && b !== uid);
    so.questions = so.questions.filter((q) => q.ownerId !== uid);
    delete so.ai[uid];
    delete so.views[uid];
    delete so.matches[uid];
  }
  bridge?.deleteAccount(uid);
  touchWorld();
}
