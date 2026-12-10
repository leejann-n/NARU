// 웹 녹음 · 재생: MediaRecorder + <audio>. 마이크는 https(또는 localhost)에서만 동작한다.
export type MicResult = 'ok' | 'denied' | 'unavailable';

let stream: MediaStream | null = null;
let rec: MediaRecorder | null = null;
let chunks: Blob[] = [];
let startedAt = 0;

export async function requestMic(): Promise<MicResult> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) return 'unavailable';
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: true });
    s.getTracks().forEach((t) => t.stop());
    return 'ok';
  } catch (e) {
    return (e as DOMException).name === 'NotFoundError' ? 'unavailable' : 'denied';
  }
}

export async function startRecording(): Promise<void> {
  stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  chunks = [];
  rec = new MediaRecorder(stream);
  rec.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
  rec.start();
  startedAt = Date.now();
}

export function stopRecording(): Promise<{ uri: string; seconds: number } | null> {
  return new Promise((resolve) => {
    if (!rec) return resolve(null);
    const r = rec;
    const seconds = (Date.now() - startedAt) / 1000;
    r.onstop = () => {
      stream?.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunks, { type: r.mimeType || 'audio/webm' });
      rec = null;
      stream = null;
      resolve({ uri: URL.createObjectURL(blob), seconds });
    };
    r.stop();
  });
}

let el: HTMLAudioElement | null = null;
export function playUri(uri: string, onEnd?: () => void): void {
  stopPlayback();
  el = new Audio(uri);
  el.onended = () => onEnd?.();
  void el.play().catch(() => onEnd?.());
}
export function stopPlayback(): void {
  el?.pause();
  el = null;
}

/** 데모 사람의 "목소리": 브라우저 음성 합성으로 문장을 읽어 준다(실제 사람 녹음이 아니다). */
export function speak(text: string, lang: 'ko' | 'ja', onEnd?: () => void): void {
  stopSpeaking();
  if (typeof speechSynthesis === 'undefined') return void onEnd?.();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === 'ko' ? 'ko-KR' : 'ja-JP';
  u.rate = 0.9;
  u.onend = () => onEnd?.();
  u.onerror = () => onEnd?.();
  speechSynthesis.speak(u);
}
export function stopSpeaking(): void {
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
}
