import { useSession } from '@/features/auth/session';
import { MISSION_SEEDS, type MissionSeed } from './missionsSeed';
import { PEOPLE, SENTENCES, type SeedPerson, type SeedSentence } from './seed';
import { dayNumber } from './format';
import { useWorld } from './useWorld';

/** 지금 로그인한 사용자(모의 세상의 주인공). 세상 상태가 바뀌면 다시 그려진다. */
export function useMe() {
  const { profile, mode } = useSession();
  const { ready, rev } = useWorld();
  return { ready: ready && !!profile, rev, uid: profile?.id ?? '', profile, isUser: mode === 'user' };
}

export function todaySentence(learning: 'ko' | 'ja'): SeedSentence {
  const list = SENTENCES[learning];
  return list[dayNumber() % list.length]!;
}

export function todayMission(cohort: 'minor' | 'adult' = 'minor'): MissionSeed {
  const list = MISSION_SEEDS.filter((m) => !(m.adultOnly && cohort === 'minor'));
  return list[dayNumber() % list.length]!;
}

/** 같은 연령 그룹의 모국어가 다른 사람들 (미성년 ↔ 성인은 섞이지 않는다 — canInteract). */
export function peopleFor(cohort: 'minor' | 'adult' | undefined, native: 'ko' | 'ja'): SeedPerson[] {
  return PEOPLE.filter((p) => p.cohort === (cohort ?? 'minor') && p.native !== native);
}
