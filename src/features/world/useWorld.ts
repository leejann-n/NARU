import { useEffect, useSyncExternalStore } from 'react';
import { getVersion, loadWorld, subscribe } from './store';

/** rev: 세상이 바뀔 때마다 커지는 번호. 읽기 함수에 넘겨 리액트 컴파일러가 결과를 재사용하지 않게 한다. */
/** 세상 상태가 바뀔 때마다 다시 그리게 하는 훅. 처음엔 저장소를 읽을 때까지 ready=false. */
export function useWorld(): { ready: boolean; rev: number } {
  const v = useSyncExternalStore(subscribe, getVersion, getVersion);
  useEffect(() => {
    void loadWorld();
  }, []);
  return { ready: v > 0, rev: v };
}
