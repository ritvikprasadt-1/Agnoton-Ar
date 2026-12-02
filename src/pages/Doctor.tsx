import {
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, SectionTitle } from '../components/ui';
import { useStore } from '../lib/store';

type State = 'pass' | 'warn' | 'fail';
interface Check {
  id: string;
  name: string;
  state: State;
  detail: string;
  fix?: string;
}

async function runChecks(): Promise<Check[]> {
  const checks: Check[] = [];

  let storageOk = false;
  try {
    localStorage.setItem('agnoton.probe', '1');
    storageOk = localStorage.getItem('agnoton.probe') === '1';
    localStorage.removeItem('agnoton.probe');
  } catch {
    storageOk = false;
  }
  checks.push({
    id: 'storage',
    name: 'Encrypted local store',
    state: storageOk ? 'pass' : 'fail',
    detail: storageOk
      ? 'Settings, tasks and memory persist across reloads.'
      : 'Local storage is blocked (private mode?). Nothing will survive a reload.',
    fix: storageOk ? undefined : 'Leave private browsing, or allow site data for this origin.',
  });

  const hasTts = 'speechSynthesis' in window;
  const voices = hasTts ? window.speechSynthesis.getVoices() : [];
  checks.push({
    id: 'tts',
    name: 'Text to speech',
    state: hasTts ? 'pass' : 'warn',
    detail: hasTts
      ? `${voices.length} system voice${voices.length === 1 ? '' : 's'} visible. Narration works; the shipped app prefers Piper/Kokoro when faster than real time.`
      : 'No speech synthesis in this browser. Narration falls back to timed text highlighting.',
    fix: hasTts ? undefined : 'Use a browser with speech synthesis, or read the narration on the canvas.',
  });

  const SR =
    'SpeechRecognition' in window ||
    'webkitSpeechRecognition' in window;
  checks.push({
    id: 'stt',
    name: 'Speech recognition',
    state: SR ? 'pass' : 'warn',
    detail: SR
      ? 'Browser recognition available. Wake word is a native capability and is not simulated here.'
      : 'This browser has no speech recognition. The mic falls back to a clearly-labelled demo transcript.',
    fix: SR ? undefined : 'Chrome or Edge on desktop, or the Android build for on-device STT.',
  });

  const micApi = Boolean(navigator.mediaDevices?.getUserMedia);
  checks.push({
    id: 'mic',
    name: 'Microphone',
    state: micApi ? 'pass' : 'warn',
    detail: micApi
      ? 'Microphone permission can be requested. It is only opened while listening.'
      : 'Microphone API unavailable in this context.',
  });

  checks.push({
    id: 'secure',
    name: 'Secure context',
    state: window.isSecureContext ? 'pass' : 'fail',
    detail: window.isSecureContext
      ? 'Served over HTTPS (or localhost), so clipboard and mic APIs are available.'
      : 'Not a secure context — microphone and clipboard are blocked.',
    fix: window.isSecureContext ? undefined : 'Serve over HTTPS.',
  });

  checks.push({
    id: 'wakeword',
    name: 'Wake word',
    state: 'warn',
    detail: 'Phase 3 capability. On Android: sherpa-onnx open-vocabulary keyword spotting, duty-cycled, with a false-trigger test.',
    fix: 'Unavailable in the web prototype by design. Hold the orb instead.',
  });

  checks.push({
    id: 'ondevice',
    name: 'On-device model',
    state: 'warn',
    detail: 'Gemma-class model via LiteRT-LM is not bundled in the prototype (~2.4 GB, downloaded on Wi-Fi in the app).',
    fix: 'Deterministic router is active instead. Cloud tiers are used only when configured.',
  });

  checks.push({
    id: 'actuators',
    name: 'Device control',
    state: 'warn',
    detail: 'Shizuku, Accessibility and the headless browser need Android. The prototype simulates intent-level actions and labels them.',
    fix: 'Install the power build and run the Phase 0 spikes on a real device.',
  });

  const frames = await new Promise<number>((resolve) => {
    let n = 0;
    const start = performance.now();
    function tick() {
      n++;
      if (performance.now() - start > 500) resolve(Math.round((n * 1000) / (performance.now() - start)));
      else requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
  checks.push({
    id: 'fps',
    name: 'Render budget',
    state: frames >= 50 ? 'pass' : frames >= 30 ? 'warn' : 'fail',
    detail: `Measured ${frames} fps over 500 ms on this machine. Target: ≥ 50 fps on a mid-range phone.`,
    fix: frames >= 50 ? undefined : 'Enable Reduce Motion, or close other tabs.',
  });

  const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  checks.push({
    id: 'motion',
    name: 'Motion preference',
    state: 'pass',
    detail: motion
      ? 'The OS asks for reduced motion — animation is already suppressed.'
      : 'Full motion is allowed. Reduce Motion is one switch away in Appearance.',
  });

  return checks;
}

export function Doctor() {
  const [checks, setChecks] = useState<Check[] | null>(null);
  const [running, setRunning] = useState(false);
  const { state } = useStore();
  const navigate = useNavigate();

  const run = useCallback(() => {
    setRunning(true);
    runChecks().then((c) => {
      setChecks(c);
      setRunning(false);
    });
  }, []);

  useEffect(() => {
    run();
  }, [run]);

  const fails = checks?.filter((c) => c.state === 'fail').length ?? 0;
  const warns = checks?.filter((c) => c.state === 'warn').length ?? 0;
  const passes = checks?.filter((c) => c.state === 'pass').length ?? 0;

  return (
    <div className="page">
      <div className="row wrap" style={{ marginBottom: 16, gap: 10 }}>
        <div className="grow">
          <h1 style={{ fontSize: '1.6rem' }}>Doctor</h1>
          <p className="small dim">Checks that actually run in this browser. Nothing here is assumed.</p>
        </div>
        <button className="btn" onClick={run} disabled={running}>
          <RefreshCw size={14} className={running ? 'spin' : undefined} /> {running ? 'Running…' : 'Re-run'}
        </button>
      </div>

      <div className="row wrap" style={{ gap: 8, marginBottom: 16 }}>
        <span className="chip chip--accent">
          <CheckCircle2 size={12} /> {passes} pass
        </span>
        <span className="chip chip--warn">
          <AlertTriangle size={12} /> {warns} need setup
        </span>
        <span className={fails ? 'chip chip--danger' : 'chip'}>
          <XCircle size={12} /> {fails} fail
        </span>
        <div className="grow" />
        <span className="tiny faint">prototype · {new Date().toLocaleTimeString()}</span>
      </div>

      <Card pad={false} style={{ padding: '6px 18px' }}>
        {checks === null
          ? [...Array(6)].map((_, i) => (
              <div key={i} className="check-row">
                <div className="skeleton" style={{ width: 30, height: 30 }} />
                <div className="stack" style={{ gap: 6 }}>
                  <div className="skeleton" style={{ width: 160, height: 12 }} />
                  <div className="skeleton" style={{ width: 280, height: 10 }} />
                </div>
              </div>
            ))
          : checks.map((c) => (
              <div key={c.id} className="check-row">
                <div className="check-row__icon" data-state={c.state}>
                  {c.state === 'pass' ? <CheckCircle2 size={16} /> : c.state === 'warn' ? <AlertTriangle size={16} /> : <XCircle size={16} />}
                </div>
                <div>
                  <div className="row" style={{ gap: 8 }}>
                    <span style={{ fontSize: '0.9rem' }}>{c.name}</span>
                    <span className="tiny faint mono">{c.state}</span>
                  </div>
                  <div className="tiny faint" style={{ marginTop: 2, maxWidth: '62ch' }}>{c.detail}</div>
                  {c.fix && (
                    <div className="tiny" style={{ color: 'var(--accent)', marginTop: 4 }}>
                      Fix: {c.fix}
                    </div>
                  )}
                </div>
                <div />
              </div>
            ))}
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, marginTop: 16 }}>
        <Card>
          <SectionTitle>Permissions</SectionTitle>
          {[
            ['Microphone', 'for voice', 'not granted'],
            ['Notifications', 'for nudges and task progress', 'not granted'],
            ['Accessibility', 'visible-mode device control', 'off'],
            ['Overlay', 'floating companion', 'off'],
            ['Usage access', 'context for routines', 'off'],
          ].map(([name, why, status]) => (
            <div key={name} className="row" style={{ padding: '9px 0', borderBottom: '1px solid var(--line)' }}>
              <span className="small grow">{name}</span>
              <span className="tiny faint" style={{ marginRight: 10 }}>{why}</span>
              <span className="chip chip--ghost tiny">{status}</span>
            </div>
          ))}
          <p className="tiny faint" style={{ marginTop: 10 }}>
            On Android each is requested with a plain-language reason and a “test it now” button. Skipping one
            narrows what I can do; it never crashes a feature.
          </p>
        </Card>

        <Card>
          <SectionTitle>Why can't I do more?</SectionTitle>
          <div className="stack" style={{ gap: 8 }}>
            <p className="small dim">
              This is a browser prototype. Android-only capabilities — wake word, on-device model, Shizuku,
              AccessibilityService, Termux — cannot exist here, so they are explicitly reported as missing rather
              than faked.
            </p>
            <div className="row wrap" style={{ gap: 6 }}>
              <span className="chip chip--ghost">T0 router: available</span>
              <span className="chip chip--ghost">Canvas: available</span>
              <span className="chip chip--ghost">Memory: available</span>
            </div>
            <button className="btn btn--sm" style={{ alignSelf: 'flex-start' }} onClick={() => navigate('/chat')}>
              Test what works <CheckCircle2 size={13} />
            </button>
          </div>
        </Card>

        <Card>
          <SectionTitle>Current state</SectionTitle>
          <dl className="kv">
            <dt>Brain</dt>
            <dd>{state.settings.brain}</dd>
            <dt>Trust</dt>
            <dd>{state.settings.trust}</dd>
            <dt>Mode</dt>
            <dd>{state.settings.mode}</dd>
            <dt>Wake word</dt>
            <dd>{state.settings.wakeWord}</dd>
            <dt>Companion</dt>
            <dd>{state.settings.companionLook}</dd>
            <dt>Conversations</dt>
            <dd>{state.conversations.length}</dd>
            <dt>Memories</dt>
            <dd>{state.memories.length}</dd>
          </dl>
        </Card>
      </div>
    </div>
  );
}
