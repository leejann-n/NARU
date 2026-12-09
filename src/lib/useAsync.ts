import { useCallback, useEffect, useRef, useState } from 'react';

export interface AsyncState<T> {
  data: T | null;
  /** 아직 이 입력(deps · reload)에 대한 결과가 없다 */
  loading: boolean;
  failed: boolean;
  reload: () => void;
}

/**
 * 비동기 조회 한 건. 입력(deps)이 바뀌거나 reload()하면 다시 부른다.
 * 효과 안에서 동기적으로 setState하지 않는다: "로딩 중"은 결과의 키가 현재 키와 다른 것으로 계산한다.
 */
export function useAsync<T>(fn: () => Promise<T>, deps: readonly (string | number | boolean | null | undefined)[]): AsyncState<T> {
  const [tick, setTick] = useState(0);
  const [res, setRes] = useState<{ key: string; data: T | null; failed: boolean } | null>(null);
  const key = [tick, ...deps].join('|');
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn;   // 아래 조회 효과보다 먼저 실행된다 (선언 순서)
  });

  useEffect(() => {
    let alive = true;
    fnRef.current().then(
      (data) => alive && setRes({ key, data, failed: false }),
      () => alive && setRes({ key, data: null, failed: true }),
    );
    return () => {
      alive = false;
    };
  }, [key]);

  const reload = useCallback(() => setTick((n) => n + 1), []);
  const fresh = res !== null && res.key === key;
  return { data: fresh ? res.data : null, loading: !fresh, failed: fresh && res.failed, reload };
}
