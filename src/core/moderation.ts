import {
  ADMIN_DECISIONS, CRITICAL_SUSPEND_REPORTERS, FALSE_REPORT_LIMIT, NORMAL_RESTRICT_REPORTERS, NORMAL_RESTRICT_WINDOW_DAYS,
  REPORTER_RESTRICT_DAYS, REPORT_REASONS, SUSPEND_DAYS, type SEVERITIES,
} from './constants';
import type { AccountStatus } from './types';

export type ReportReason = keyof typeof REPORT_REASONS;
export type Severity = (typeof SEVERITIES)[number];
export type Report = { reporterId: string; reason: ReportReason; createdAt: Date };
export type QueuePriority = 'top' | 'normal' | 'low';

export function reportSeverity(reason: ReportReason): Severity {
  return REPORT_REASONS[reason];
}

const STATUS_RANK: Record<AccountStatus, number> = { active: 0, restricted: 1, suspended: 2, banned: 3 };
const maxStatus = (a: AccountStatus, b: AccountStatus): AccountStatus => (STATUS_RANK[a] >= STATUS_RANK[b] ? a : b);

export type AutoAction = {
  status: AccountStatus;
  hideContent: boolean;
  autoBlock: string[];
  queuePriority: QueuePriority;
};

/**
 * 한 대상에 쌓인 신고 → 자동 조치 (M1~M3). 같은 신고자는 몇 번 신고해도 1명.
 * 상태는 올라가기만 한다(이미 정지인 계정이 restricted로 내려가지 않는다).
 */
export function decideAutoAction(reports: readonly Report[], current: AccountStatus, now: Date): AutoAction {
  const critical = reports.filter((r) => reportSeverity(r.reason) === 'critical');
  const criticalReporters = [...new Set(critical.map((r) => r.reporterId))];

  const windowStart = now.getTime() - NORMAL_RESTRICT_WINDOW_DAYS * 86_400_000;
  const normalReporters = new Set(
    reports
      .filter((r) => ['high', 'normal'].includes(reportSeverity(r.reason)) && r.createdAt.getTime() >= windowStart)
      .map((r) => r.reporterId),
  );

  let status: AccountStatus = current;
  if (criticalReporters.length >= CRITICAL_SUSPEND_REPORTERS) status = maxStatus(status, 'suspended');
  else if (criticalReporters.length >= 1) status = maxStatus(status, 'restricted');
  if (normalReporters.size >= NORMAL_RESTRICT_REPORTERS) status = maxStatus(status, 'restricted');

  const hasCritical = criticalReporters.length > 0;
  const hasHighOrNormal = reports.some((r) => ['high', 'normal'].includes(reportSeverity(r.reason)));
  return {
    status,
    hideContent: hasCritical,
    autoBlock: criticalReporters,
    queuePriority: hasCritical ? 'top' : hasHighOrNormal ? 'normal' : 'low',
  };
}

export type StatusEvent = 'restrict' | 'suspend' | 'ban' | 'dismiss' | 'suspension_expired';

/** active → restricted → suspended → banned. 올리는 이벤트는 낮추지 않고, banned는 되돌릴 수 없다. */
export function transitionStatus(status: AccountStatus, event: StatusEvent): AccountStatus {
  if (status === 'banned') return 'banned';
  switch (event) {
    case 'restrict': return maxStatus(status, 'restricted');
    case 'suspend': return maxStatus(status, 'suspended');
    case 'ban': return 'banned';
    case 'dismiss': return status === 'restricted' ? 'active' : status;
    case 'suspension_expired': return status === 'suspended' ? 'active' : status;
  }
}

export type AdminDecision = (typeof ADMIN_DECISIONS)[number];

/** status가 null이면 상태를 바꾸지 않는다(경고: 알림 1회 + 기록만). */
export function adminDecisionStatus(d: AdminDecision): { status: AccountStatus | null; days: number | null } {
  if (d === 'suspend_7d' || d === 'suspend_30d') return { status: 'suspended', days: SUSPEND_DAYS[d] };
  if (d === 'ban') return { status: 'banned', days: null };
  if (d === 'warn') return { status: null, days: null };
  return { status: 'active', days: null }; // dismiss: 숨김 · 제한 해제
}

/** M4: 허위 신고 확정 3회 → 신고 기능 30일 제한. */
export function reporterRestriction(confirmedFalseReports: number): { days: number } | null {
  return confirmedFalseReports >= FALSE_REPORT_LIMIT ? { days: REPORTER_RESTRICT_DAYS } : null;
}
