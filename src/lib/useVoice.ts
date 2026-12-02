import { useCallback, useEffect, useRef, useState } from 'react';

export type AudioState = 'idle' | 'listening' | 'thinking' | 'speaking';

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: any) => void) | null;
  onerror: ((e: any) => void) | null;
  onend: (() => void) | null;
};

function getRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as
    | (new () => SpeechRecognitionLike)
    | null;
}

/**
 * Browser voice. Two honest fallbacks:
 *  - no SpeechRecognition → a labelled demo transcript, never a silent failure
 *  - no speechSynthesis → narration runs on a timer, text only
 */
export function useVoice(onTranscript?: (text: string, source: 'browser' | 'demo') => void) {
  const [state, setState] = useState<AudioState>('idle');
  const [supported, setSupported] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const timerRef = useRef<number | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    setSupported(Boolean(getRecognitionCtor()));
    return () => {
      mounted.current = false;
      recRef.current?.abort();
      if (timerRef.current) window.clearTimeout(timerRef.current);
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  const stop = useCallback(() => {
    recRef.current?.stop();
    recRef.current = null;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setState('idle');
  }, []);

  const startListening = useCallback(() => {
    if (state === 'listening') {
      stop();
      return;
    }
    setError(null);
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      setState('listening');
      timerRef.current = window.setTimeout(() => {
        if (!mounted.current) return;
        setState('idle');
        onTranscript?.('Explain how a transformer works', 'demo');
        setError('Speech recognition is unavailable in this browser — a demo transcript was used.');
      }, 1600);
      return;
    }
    try {
      const rec = new Ctor();
      rec.lang = 'en-IN';
      rec.continuous = false;
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (e: any) => {
        const text = e.results?.[0]?.[0]?.transcript ?? '';
        setState('idle');
        if (text) onTranscript?.(text, 'browser');
      };
      rec.onerror = (e: any) => {
        setState('idle');
        setError(e?.error === 'not-allowed' ? 'Microphone permission was denied.' : `Speech error: ${e?.error ?? 'unknown'}`);
      };
      rec.onend = () => setState((s) => (s === 'listening' ? 'idle' : s));
      recRef.current = rec;
      rec.start();
      setState('listening');
    } catch {
      setState('idle');
      setError('Could not start the microphone.');
    }
  }, [onTranscript, state, stop]);

  const speak = useCallback(
    (
      text: string,
      opts: {
        rate?: number;
        pitch?: number;
        onWord?: (charIndex: number) => void;
        onDone?: () => void;
      } = {},
    ) => {
      if (!('speechSynthesis' in window)) {
        opts.onDone?.();
        return false;
      }
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = opts.rate ?? 1;
      u.pitch = opts.pitch ?? 1.02;
      u.lang = 'en-IN';
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => /en-IN/i.test(v.lang) && /female|google|microsoft/i.test(v.name)) ??
        voices.find((v) => /en-IN/i.test(v.lang)) ??
        voices.find((v) => /en-GB|en-US/i.test(v.lang));
      if (preferred) u.voice = preferred;
      u.onstart = () => mounted.current && setState('speaking');
      u.onboundary = (ev) => {
        if ((ev as SpeechSynthesisEvent).name === 'word' || true) opts.onWord?.(ev.charIndex);
      };
      u.onend = () => {
        if (mounted.current) setState('idle');
        opts.onDone?.();
      };
      u.onerror = () => {
        if (mounted.current) setState('idle');
        opts.onDone?.();
      };
      window.speechSynthesis.speak(u);
      return true;
    },
    [],
  );

  return { state, setState, supported, error, setError, startListening, stop, speak };
}
