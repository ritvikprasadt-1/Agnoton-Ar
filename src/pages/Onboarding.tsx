import {
  ArrowRight,
  Brain,
  Check,
  Mic,
  MonitorSmartphone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Orb } from '../components/Orb';
import { Seg } from '../components/ui';
import { useStore } from '../lib/store';
import type { BrainMode } from '../lib/types';

type Grant = 'mic' | 'screen' | 'notifications';

export function Onboarding() {
  const { state, setSettings } = useStore();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [wake, setWake] = useState(state.settings.wakeWord || 'Agnoton');
  const [brain, setBrain] = useState<BrainMode>(state.settings.brain);
  const [grants, setGrants] = useState<Record<Grant, boolean>>({ mic: false, screen: false, notifications: false });
  const [micNote, setMicNote] = useState<string | null>(null);

  const steps = ['Ignite', 'Voice', 'Screen', 'Brain', 'Ready'];

  async function askMic() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setGrants((g) => ({ ...g, mic: true, notifications: g.notifications }));
      setMicNote('Microphone works. I heard nothing and stored nothing.');
    } catch {
      setMicNote('Microphone was declined. Hold-to-talk still works where the browser allows it; wake word needs Android.');
    }
  }

  function finish() {
    setSettings({
      wakeWord: wake.trim() || 'Agnoton',
      brain,
      onboardingComplete: true,
    });
    try {
      localStorage.setItem('agnoton.grants', JSON.stringify(grants));
    } catch {
      /* ignore */
    }
    navigate('/');
  }

  return (
    <div className="onboard">
      <div className="onboard__card">
        <div className="onboard__steps" aria-label={`Step ${step + 1} of 5`}>
          {steps.map((s, i) => (
            <span key={s} data-on={i <= step} />
          ))}
        </div>

        {step === 0 && (
          <div className="stack" style={{ gap: 18, alignItems: 'center', textAlign: 'center' }}>
            <Orb size={132} state="idle" />
            <div>
              <h1 style={{ fontSize: '1.75rem', marginBottom: 8 }}>I'm Agnoton.</h1>
              <p className="small dim">
                I can show you things, do things on your phone, and stay around when you need me. Everything is
                local-first, and I will never pretend an action worked when it didn't.
              </p>
            </div>
            <div className="row wrap" style={{ gap: 8, justifyContent: 'center' }}>
              <span className="chip chip--accent">show</span>
              <span className="chip chip--accent">do</span>
              <span className="chip chip--accent">stay</span>
            </div>
            <button className="btn btn--primary" style={{ width: '100%' }} onClick={() => setStep(1)}>
              Let's set up <ArrowRight size={16} />
            </button>
          </div>
        )}

        {step === 1 && (
          <div className="stack" style={{ gap: 16 }}>
            <div className="row" style={{ gap: 12 }}>
              <Orb size={44} state="listening" />
              <div>
                <h2 style={{ fontSize: '1.25rem' }}>What should I answer to?</h2>
                <p className="tiny faint">Any word works. Say it three times later to tune sensitivity.</p>
              </div>
            </div>
            <input
              className="text-input"
              value={wake}
              onChange={(e) => setWake(e.target.value)}
              aria-label="Wake word"
              placeholder="Agnoton"
            />
            <div className="onboard__benefit">
              <Mic size={16} style={{ flex: 'none', marginTop: 2 }} />
              <div>
                <strong style={{ fontSize: '0.85rem' }}>Microphone</strong>
                <div className="tiny">Only opens while listening. A visible indicator is always on, and one tap mutes.</div>
              </div>
            </div>
            <div className="row">
              <button className="btn" onClick={askMic}>
                <Mic size={15} /> Test microphone
              </button>
              {grants.mic && <span className="chip chip--accent"><Check size={12} /> works</span>}
            </div>
            {micNote && <p className="tiny faint">{micNote}</p>}
            <p className="tiny faint">
              If you skip: hold the orb to talk, or type. Voice replies still work. Wake word needs the Android
              build.
            </p>
            <div className="row">
              <button className="btn btn--ghost" onClick={() => setStep(2)}>Skip</button>
              <div className="grow" />
              <button className="btn btn--primary" onClick={() => setStep(2)}>Continue <ArrowRight size={15} /></button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="stack" style={{ gap: 16 }}>
            <div className="row" style={{ gap: 12 }}>
              <MonitorSmartphone size={28} color="var(--accent)" />
              <div>
                <h2 style={{ fontSize: '1.25rem' }}>Should I be able to see the screen?</h2>
                <p className="tiny faint">Only when you ask. Never in the background without the visible indicator.</p>
              </div>
            </div>
            <div className="stack" style={{ gap: 10 }}>
              {[
                ['Explain what is on screen', 'I read the current view and draw an explainer'],
                ['Fill a form for you', 'I type only after you approve the draft'],
                ['Never on secure screens', 'Banking and password fields are redacted or blocked'],
              ].map(([t, d]) => (
                <div key={t} className="onboard__benefit">
                  <ShieldCheck size={16} style={{ flex: 'none', marginTop: 2 }} />
                  <div>
                    <strong style={{ fontSize: '0.85rem' }}>{t}</strong>
                    <div className="tiny">{d}</div>
                  </div>
                </div>
              ))}
            </div>
            <p className="tiny faint">
              This browser can't grant screen access — that's Android Accessibility or Shizuku, and only in the
              power build. If you skip, every other capability still works.
            </p>
            <div className="row">
              <button className="btn btn--ghost" onClick={() => setStep(3)}>Skip</button>
              <div className="grow" />
              <button className="btn btn--primary" onClick={() => setStep(3)}>Continue <ArrowRight size={15} /></button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="stack" style={{ gap: 16 }}>
            <div className="row" style={{ gap: 12 }}>
              <Brain size={28} color="var(--accent)" />
              <div>
                <h2 style={{ fontSize: '1.25rem' }}>Pick a brain</h2>
                <p className="tiny faint">You can change this any time. No API key needed.</p>
              </div>
            </div>
            <Seg<BrainMode>
              label="Brain"
              value={brain}
              onChange={setBrain}
              options={[
                { value: 'auto', label: 'Auto' },
                { value: 'fast', label: 'Fast' },
                { value: 'smart', label: 'Smart' },
                { value: 'private', label: 'Private' },
              ]}
            />
            <p className="small dim">
              {brain === 'private'
                ? 'Everything stays on the device. Slower on hard tasks, and honest when it cannot answer.'
                : brain === 'smart'
                  ? 'Escalates to a stronger cloud tier for explainers and code. Uses your daily energy budget.'
                  : 'Free by default. On-device handles the easy work; the gateway handles the rest.'}
            </p>
            <div className="onboard__benefit">
              <Sparkles size={16} style={{ flex: 'none', marginTop: 2 }} />
              <div>
                <strong style={{ fontSize: '0.85rem' }}>No key, ever, in the APK</strong>
                <div className="tiny">Cloud models are reached through a gateway with quotas and a hard spend cap.</div>
              </div>
            </div>
            <div className="row">
              <button className="btn btn--ghost" onClick={() => setStep(4)}>Skip</button>
              <div className="grow" />
              <button className="btn btn--primary" onClick={() => setStep(4)}>Continue <ArrowRight size={15} /></button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="stack" style={{ gap: 18 }}>
            <div className="row" style={{ gap: 12 }}>
              <Orb size={64} />
              <div>
                <h2 style={{ fontSize: '1.35rem' }}>Ready.</h2>
                <p className="tiny faint">Wake word: “{wake || 'Agnoton'}” · brain: {brain}</p>
              </div>
            </div>
            <div className="stack" style={{ gap: 8 }}>
              {[
                'Explain anything on an animated canvas',
                'Set reminders that work offline',
                'Keep a memory you can read, export and delete',
                'Ask before anything costly or irreversible',
              ].map((t) => (
                <div key={t} className="row">
                  <Check size={14} color="var(--accent)" />
                  <span className="small dim">{t}</span>
                </div>
              ))}
            </div>
            <button className="btn btn--primary" style={{ width: '100%' }} onClick={finish}>
              Enter Agnoton <ArrowRight size={16} />
            </button>
            <p className="tiny faint" style={{ textAlign: 'center' }}>
              This prototype has no account and sends nothing anywhere.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
