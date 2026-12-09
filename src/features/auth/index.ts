import type { AppApi } from './api';
import { supabaseApi } from './supabaseApi';

// 모의 서버는 EXPO_PUBLIC_NARU_MOCK=1 로 빌드할 때만 번들에 들어간다 (ADR-020). 프로덕션 빌드에서는 이 분기가 통째로 사라진다.
export function getApi(): AppApi {
  if (process.env.EXPO_PUBLIC_NARU_MOCK === '1') {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require('./mockApi') as typeof import('./mockApi')).mockApi;
  }
  return supabaseApi;
}
