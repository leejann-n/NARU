import { NOTIFICATION_FORBIDDEN_KEYS, NOTIFICATION_KINDS } from './constants';

export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

export function isNotificationKind(v: string): v is NotificationKind {
  return (NOTIFICATION_KINDS as readonly string[]).includes(v);
}

export function unreadCount(list: readonly { readAt: string | null }[]): number {
  return list.filter((n) => n.readAt === null).length;
}

export function hasUnreadDot(list: readonly { readAt: string | null }[]): boolean {
  return unreadCount(list) > 0;
}

/** payload에 비공개 값(나이 · 성별 · 그룹 · 생년월일)이 있으면 거부 (N4). 중첩 키도 검사한다. */
export function validateNotificationPayload(
  payload: Record<string, unknown>,
): { ok: true } | { ok: false; offending: string[] } {
  const offending: string[] = [];
  const normalize = (k: string) => k.toLowerCase().replace(/[^a-z0-9]/g, '');
  const walkValue = (v: unknown, path: string) => {
    if (Array.isArray(v)) v.forEach((item, i) => walkValue(item, `${path}[${i}]`));
    else if (v && typeof v === 'object') walk(v as Record<string, unknown>, path);
  };
  const walk = (obj: Record<string, unknown>, prefix: string) => {
    for (const [k, v] of Object.entries(obj)) {
      const path = prefix ? `${prefix}.${k}` : k;
      if ((NOTIFICATION_FORBIDDEN_KEYS as readonly string[]).includes(normalize(k))) offending.push(path);
      walkValue(v, path);
    }
  };
  walk(payload, '');
  return offending.length === 0 ? { ok: true } : { ok: false, offending };
}
