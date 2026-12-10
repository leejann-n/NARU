// 모의 모드 전용: 녹음 파일을 브라우저 IndexedDB에 저장해 새로고침 뒤에도 다시 들을 수 있게 한다.
// 실서버는 비공개 Storage + 서명 URL을 쓰므로 이 파일은 쓰이지 않는다. 앱(네이티브)에서는 아무것도 하지 않는다.
const DB = 'naru-mock-audio';
const STORE = 'clips';
const enabled = () => process.env.EXPO_PUBLIC_NARU_MOCK === '1' && typeof indexedDB !== 'undefined';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  if (!enabled()) return undefined;
  try {
    const db = await open();
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    return undefined;   // 저장 실패는 조용히 넘어간다(이 탭 메모리로는 계속 재생된다)
  }
}

export async function saveClip(id: string, blobUrl: string): Promise<void> {
  if (!enabled()) return;
  try {
    const blob = await (await fetch(blobUrl)).blob();
    await run('readwrite', (s) => s.put(blob, id));
  } catch {
    // ignore
  }
}

export async function loadClipUrl(id: string): Promise<string | undefined> {
  const blob = await run<Blob | undefined>('readonly', (s) => s.get(id) as IDBRequest<Blob | undefined>);
  return blob ? URL.createObjectURL(blob) : undefined;
}

export const removeClip = (id: string) => run('readwrite', (s) => s.delete(id));
export const clearClips = () => run('readwrite', (s) => s.clear());
