import { useCallback, useEffect, useRef, useState } from 'react';

// A tiny, generated music-box melody keeps the site lightweight: no audio file
// needs to be downloaded, and it never starts before the visitor asks for it.
const melody = [659.25, 783.99, 880, 783.99, 659.25, 587.33, 523.25, 587.33, 659.25, 523.25, 493.88, 523.25];

export function useChristmasMusic() {
  const [enabled, setEnabled] = useState(false);
  const enabledRef = useRef(false);
  const contextRef = useRef(null);
  const timerRef = useRef(null);
  const stepRef = useRef(0);

  const stop = useCallback(() => {
    enabledRef.current = false;
    setEnabled(false);
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
    if (contextRef.current && contextRef.current.state !== 'closed') {
      contextRef.current.close().catch(() => {});
    }
    contextRef.current = null;
  }, []);

  const toggle = useCallback(async () => {
    if (enabledRef.current) {
      stop();
      return false;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return false;
    try {
      const context = new AudioContext();
      contextRef.current = context;
      await context.resume();
      enabledRef.current = true;
      setEnabled(true);
      const playNote = () => {
        if (!enabledRef.current || context.state === 'closed') return;
        const now = context.currentTime;
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.value = melody[stepRef.current % melody.length];
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.035, now + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(now);
        oscillator.stop(now + 0.4);
        if (stepRef.current % 4 === 0) {
          const bass = context.createOscillator();
          const bassGain = context.createGain();
          bass.type = 'triangle';
          bass.frequency.value = melody[stepRef.current % melody.length] / 4;
          bassGain.gain.setValueAtTime(0.0001, now);
          bassGain.gain.exponentialRampToValueAtTime(0.018, now + 0.03);
          bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
          bass.connect(bassGain);
          bassGain.connect(context.destination);
          bass.start(now);
          bass.stop(now + 0.72);
        }
        stepRef.current += 1;
      };
      playNote();
      timerRef.current = window.setInterval(playNote, 420);
      return true;
    } catch {
      stop();
      return false;
    }
  }, [stop]);

  useEffect(() => () => stop(), [stop]);

  return { enabled, toggle };
}
