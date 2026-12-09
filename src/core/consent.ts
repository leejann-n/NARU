import { REQUIRED_SIGNUP_CONSENTS, VOICE_CONSENT } from './constants';

export type ConsentRecord = { type: string; version: string; agreedAt: string; withdrawnAt: string | null };

function active(records: readonly ConsentRecord[], type: string): ConsentRecord | undefined {
  // 같은 종류의 가장 최근 기록 기준 — 철회 뒤 재동의하면 재동의가 유효하다.
  const latest = records
    .filter((r) => r.type === type)
    .reduce<ConsentRecord | undefined>((a, r) => (a === undefined || r.agreedAt >= a.agreedAt ? r : a), undefined);
  return latest && latest.withdrawnAt === null ? latest : undefined;
}

/** 필수 4종이 모두 유효할 때만 가입 가능 (A-07). */
export function canSignUp(records: readonly ConsentRecord[]): boolean {
  return REQUIRED_SIGNUP_CONSENTS.every((t) => active(records, t) !== undefined);
}

/** 음성 동의가 유효할 때만 녹음 화면 진입 가능 (V1, K4). */
export function canRecord(records: readonly ConsentRecord[]): boolean {
  return active(records, VOICE_CONSENT) !== undefined;
}

/** 현재 문서 버전과 다른 동의의 종류 목록 → 재동의 화면 (K1). */
export function consentsNeedingReconsent(
  records: readonly ConsentRecord[],
  currentVersions: Readonly<Record<string, string>>,
): string[] {
  return Object.entries(currentVersions)
    .filter(([type, version]) => {
      const r = active(records, type);
      return r !== undefined && r.version !== version;
    })
    .map(([type]) => type);
}
