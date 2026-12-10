import { useEffect, useRef, useState } from 'react';
import { validateRecordingDuration } from '@/core/evaluation';
import { RECORDING_MAX_SECONDS } from '@/core/constants';
import { playUri, requestMic, startRecording, stopPlayback, stopRecording, stopSpeaking } from '@/lib/audio';

export type Phase = 'idle' | 'recording' | 'recorded';
export type RecProblem = 'short' | 'denied' | 'unavailable' | null;

/** 녹음 한 건의 상태기계(0.5초 미만 거부 · 30초 자동 종료 · 마이크 권한 문제). 오늘의 한 문장과 말로 답하기가 함께 쓴다. */
export function useRecorder() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [left, setLeft] = useState(RECORDING_MAX_SECONDS);
  const [take, setTake] = useState<{ uri: string; seconds: number } | null>(null);
  const [problem, setProblem] = useState<RecProblem>(null);
  const [playing, setPlaying] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const t0 = useRef(0);

  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
      stopPlayback();
      stopSpeaking();
    },
    [],
  );

  const finish = async () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    const r = await stopRecording();
    if (!r || !validateRecordingDuration(r.seconds).ok) {
      setProblem('short');
      setPhase('idle');
      return;
    }
    setTake(r);
    setPhase('recorded');
  };

  const begin = async () => {
    setProblem(null);
    const mic = await requestMic();
    if (mic !== 'ok') return setProblem(mic === 'denied' ? 'denied' : 'unavailable');
    try {
      await startRecording();
    } catch {
      return setProblem('unavailable');
    }
    stopSpeaking();
    setPhase('recording');
    setLeft(RECORDING_MAX_SECONDS);
    t0.current = Date.now();
    timer.current = setInterval(() => {
      const remain = Math.max(0, RECORDING_MAX_SECONDS - Math.floor((Date.now() - t0.current) / 1000));
      setLeft(remain);
      if (remain <= 0) void finish();
    }, 250);
  };

  const reset = () => {
    stopPlayback();
    setPlaying(false);
    setTake(null);
    setPhase('idle');
  };

  const togglePlay = () => {
    if (playing) {
      stopPlayback();
      setPlaying(false);
    } else if (take) {
      setPlaying(true);
      playUri(take.uri, () => setPlaying(false));
    }
  };

  return { phase, left, take, problem, playing, begin, finish, reset, togglePlay };
}
