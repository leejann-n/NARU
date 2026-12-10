// 녹음 · 재생 (앱). 웹은 audio.web.ts. 앱 구현은 expo-audio — 데모 최종 결과물은 웹이라 앱 실기기 확인은 미룬다.
import { AudioModule, RecordingPresets, setAudioModeAsync, createAudioPlayer } from 'expo-audio';

export type MicResult = 'ok' | 'denied' | 'unavailable';

interface NativeRecorder { prepareToRecordAsync(): Promise<void>; record(): void; stop(): Promise<void>; uri: string | null }
const Recorder = (AudioModule as unknown as { AudioRecorder: new (o: unknown) => NativeRecorder }).AudioRecorder;
let recorder: NativeRecorder | null = null;
let startedAt = 0;

export async function requestMic(): Promise<MicResult> {
  try {
    const r = await AudioModule.requestRecordingPermissionsAsync();
    return r.granted ? 'ok' : 'denied';
  } catch {
    return 'unavailable';
  }
}

export async function startRecording(): Promise<void> {
  await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
  recorder = new Recorder(RecordingPresets.HIGH_QUALITY);
  await recorder.prepareToRecordAsync();
  recorder.record();
  startedAt = Date.now();
}

export async function stopRecording(): Promise<{ uri: string; seconds: number } | null> {
  if (!recorder) return null;
  await recorder.stop();
  const uri = recorder.uri;
  recorder = null;
  return uri ? { uri, seconds: (Date.now() - startedAt) / 1000 } : null;
}

let player: ReturnType<typeof createAudioPlayer> | null = null;
export function playUri(uri: string, onEnd?: () => void): void {
  stopPlayback();
  player = createAudioPlayer({ uri });
  player.addListener('playbackStatusUpdate', (s) => {
    if (s.didJustFinish) onEnd?.();
  });
  player.play();
}
export function stopPlayback(): void {
  player?.pause();
  player?.release();
  player = null;
}

/** 목소리 예시(데모 사람) 재생은 앱에서는 지원하지 않는다. */
export function speak(_text: string, _lang: 'ko' | 'ja', onEnd?: () => void): void {
  onEnd?.();
}
export function stopSpeaking(): void {}
