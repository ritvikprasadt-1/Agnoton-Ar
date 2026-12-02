import {
  ArrowRight,
  Cpu,
  Eye,
  KeyRound,
  Palette,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Orb } from '../components/Orb';
import { Card, Field, Seg, SectionTitle, Switch } from '../components/ui';
import { __clearStorage, useStore } from '../lib/store';
import type { BrainMode, CompanionLook, OrbSize, TrustLevel } from '../lib/types';

const SECTIONS = [
  { id: 'brain', label: 'Brain', icon: Cpu },
  { id: 'voice', label: 'Voice', icon: Volume2 },
  { id: 'companion', label: 'Companion', icon: Sparkles },
  { id: 'automation', label: 'Automation & trust', icon: ShieldCheck },
  { id: 'privacy', label: 'Privacy', icon: Eye },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'about', label: 'About', icon: KeyRound },
] as const;

type SectionId = (typeof SECTIONS)[number]['id'];

export function Settings() {
  const { state, setSettings, dispatch } = useStore();
  const navigate = useNavigate();
  const [section, setSection] = useState<SectionId>('brain');
  const s = state.settings;

  return (
    <div className="page">
      <h1 style={{ fontSize: '1.6rem', marginBottom: 4 }}>Settings</h1>
      <p className="small dim" style={{ marginBottom: 20 }}>
        Everything here is stored on this device. No account, no sync.
      </p>

      <div className="settings-grid">
        <nav className="settings-nav" aria-label="Settings sections">
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <button key={id} data-active={section === id} onClick={() => setSection(id)}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Icon size={14} /> {label}
              </span>
            </button>
          ))}
        </nav>

        <div className="stack">
          {section === 'brain' && (
            <>
              <Card>
                <SectionTitle>Which brain answers</SectionTitle>
                <Seg<BrainMode>
                  label="Brain mode"
                  value={s.brain}
                  onChange={(brain) => setSettings({ brain })}
                  options={[
                    { value: 'auto', label: 'Auto' },
                    { value: 'fast', label: 'Fast' },
                    { value: 'smart', label: 'Smart' },
                    { value: 'private', label: 'Private' },
                  ]}
                />
                <div className="stack" style={{ gap: 8, marginTop: 14 }}>
                  <p className="small dim">
                    {s.brain === 'private'
                      ? 'Private: every request stays on-device (T0). Slower on hard tasks, but nothing leaves.'
                      : s.brain === 'smart'
                        ? 'Smart: escalates to T2 for explainers and code. Costs energy from your daily budget.'
                        : s.brain === 'fast'
                          ? 'Fast: stays on the cheapest tier that can do the job. UI steps and chat go to T1.'
                          : 'Auto: picks per task from connectivity, battery, complexity and privacy. The badge shows what answered.'}
                  </p>
                  <div className="row wrap" style={{ gap: 6 }}>
                    <span className="chip chip--accent">T0 on-device · free</span>
                    <span className="chip">T1 fast · cheap</span>
                    <span className="chip">T2 workhorse · paid tier</span>
                    <span className="chip">T3 premium · Pro</span>
                  </div>
                </div>
                <Field title="Daily energy" help="Shown as a budget so you always know what a request costs.">
                  <span className="mono small">{s.energy} / 100</span>
                </Field>
                <Field title="Gateway" help="Rotate this without shipping an app update. Bring-your-own-key is an advanced override.">
                  <input
                    className="text-input"
                    style={{ maxWidth: 260 }}
                    value={s.gatewayUrl}
                    onChange={(e) => setSettings({ gatewayUrl: e.target.value })}
                    aria-label="Gateway URL"
                  />
                </Field>
                <p className="tiny faint" style={{ marginTop: 10 }}>
                  No provider keys are ever stored in the client. Cloud models are reached through the gateway,
                  with per-device quotas and a spend cap that degrades to cheaper tiers.
                </p>
              </Card>

              <Card>
                <SectionTitle>On-device model</SectionTitle>
                <div className="row" style={{ marginBottom: 10 }}>
                  <Orb size={44} />
                  <div className="grow">
                    <div className="small">Gemma-class · LiteRT-LM</div>
                    <div className="tiny faint">Not installed in this preview · download only on Wi-Fi</div>
                  </div>
                  <span className="chip chip--warn">not installed</span>
                </div>
                <p className="tiny faint">
                  In the shipped app: a resumable, integrity-checked download (~2.4 GB), deletable at any time.
                  Devices under 6 GB RAM keep the deterministic router and stay cloud-first.
                </p>
              </Card>
            </>
          )}

          {section === 'voice' && (
            <>
              <Card>
                <SectionTitle>Wake word</SectionTitle>
                <Field
                  title="What should I answer to?"
                  help="Any word works with open-vocabulary keyword spotting. “Agnoton” is the default."
                >
                  <input
                    className="text-input"
                    style={{ maxWidth: 200 }}
                    value={s.wakeWord}
                    onChange={(e) => setSettings({ wakeWord: e.target.value })}
                    aria-label="Wake word"
                  />
                </Field>
                <Field title="Speak replies aloud" help="Streams sentence by sentence. Barge-in supported.">
                  <Switch checked={s.ttsEnabled} onChange={(ttsEnabled) => setSettings({ ttsEnabled })} label="Speak replies" />
                </Field>
                <Field title="Voice" help="One signature voice. Never a cloned celebrity.">
                  <select className="select" value={s.voiceName} onChange={(e) => setSettings({ voiceName: e.target.value })} aria-label="Voice">
                    <option>Mira</option>
                    <option>Kestrel</option>
                    <option>System</option>
                  </select>
                </Field>
                <Field title="Speaking rate" help="0.6× to 1.4×, applied on top of the measured device speed.">
                  <input
                    type="range"
                    min={0.6}
                    max={1.4}
                    step={0.1}
                    value={s.speechRate}
                    onChange={(e) => setSettings({ speechRate: Number(e.target.value) })}
                    aria-label="Speaking rate"
                    style={{ maxWidth: 180 }}
                  />
                </Field>
                <p className="tiny faint" style={{ marginTop: 10 }}>
                  This preview uses your browser's speech engine. On Android, TTS is tiered by measured speed:
                  Piper → Kokoro (only where faster than real time) → system TTS.
                </p>
              </Card>
              <Card>
                <SectionTitle>Listening</SectionTitle>
                <p className="small dim">
                  Hold the orb to talk. The mic indicator appears whenever the microphone is open, and one tap
                  mutes. Wake-word listening is duty-cycled so it does not drain the battery.
                </p>
                <div className="row" style={{ marginTop: 10 }}>
                  <span className="chip chip--accent">mic indicator on</span>
                  <span className="chip">duty-cycled</span>
                  <span className="chip">Hindi tested in Phase 0</span>
                </div>
              </Card>
            </>
          )}

          {section === 'companion' && (
            <>
              <Card>
                <SectionTitle>Looks</SectionTitle>
                <div className="row wrap" style={{ gap: 14, marginBottom: 14 }}>
                  {(['core', 'halo', 'seed'] as CompanionLook[]).map((look) => (
                    <button
                      key={look}
                      onClick={() => setSettings({ companionLook: look })}
                      aria-pressed={s.companionLook === look}
                      style={{
                        border: 0,
                        background: 'transparent',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 8,
                        padding: 10,
                        borderRadius: 16,
                        outline: s.companionLook === look ? '1px solid var(--accent-line)' : '1px solid transparent',
                        cursor: 'pointer',
                        color: 'inherit',
                      }}
                    >
                      <Orb size={62} look={look} label={`${look} look`} />
                      <span className="tiny" style={{ textTransform: 'capitalize' }}>{look}</span>
                    </button>
                  ))}
                </div>
                <Field title="Size">
                  <Seg<OrbSize>
                    label="Orb size"
                    value={s.orbSize}
                    onChange={(orbSize) => setSettings({ orbSize })}
                    options={[
                      { value: 'small', label: 'S' },
                      { value: 'medium', label: 'M' },
                      { value: 'large', label: 'L' },
                    ]}
                  />
                </Field>
                <Field title="Status chip" help="Shows what the agent is looking at. Auto-hides on secure screens and during calls.">
                  <Switch checked={s.statusChip} onChange={(statusChip) => setSettings({ statusChip })} label="Status chip" />
                </Field>
                <Field title="Hide on secure screens" help="Banking apps and FLAG_SECURE windows always hide the overlay.">
                  <Switch checked={s.secureHide} onChange={(secureHide) => setSettings({ secureHide })} label="Hide on secure screens" />
                </Field>
                <p className="tiny faint" style={{ marginTop: 10 }}>
                  Drag the orb anywhere; it snaps to the nearest edge and restores after a restart.
                </p>
              </Card>
              <Card>
                <SectionTitle>Modes</SectionTitle>
                <Seg
                  label="Agent mode"
                  value={s.mode}
                  onChange={(mode) => setSettings({ mode })}
                  options={[
                    { value: 'background', label: 'Background' },
                    { value: 'visible', label: 'Visible' },
                  ]}
                />
                <p className="small dim" style={{ marginTop: 10 }}>
                  {s.mode === 'background'
                    ? 'Background: tasks run while you keep using the phone. Needs Shizuku (power build) or the headless browser.'
                    : 'Visible: the app opens in front with an overlay, then closes and returns you where you were.'}
                </p>
              </Card>
            </>
          )}

          {section === 'automation' && (
            <>
              <Card>
                <SectionTitle>Trust level</SectionTitle>
                <Seg<TrustLevel>
                  label="Trust level"
                  value={s.trust}
                  onChange={(trust) => setSettings({ trust })}
                  options={[
                    { value: 'cautious', label: 'Cautious' },
                    { value: 'balanced', label: 'Balanced' },
                    { value: 'autonomous', label: 'Autonomous' },
                  ]}
                />
                <p className="small dim" style={{ marginTop: 10 }}>
                  {s.trust === 'cautious'
                    ? 'Cautious: asks before anything outbound, installing or irreversible. Read-only steps never ask.'
                    : s.trust === 'autonomous'
                      ? 'Autonomous: auto-approves outbound actions for allow-listed apps. Money, credentials and deletion always ask.'
                      : 'Balanced: auto-approves reversible actions, asks once per app or contact for outbound actions.'}
                </p>
              </Card>
              <Card>
                <SectionTitle>Risk ladder</SectionTitle>
                {[
                  ['L0', 'Read-only', 'Reads the screen, searches, looks things up. Never asks.'],
                  ['L1', 'Reversible', 'Opens apps, sets reminders, types into a draft. Offers undo.'],
                  ['L2', 'Outbound', 'Sends a message, submits a form. Asks once, then offers “always allow”.'],
                  ['L3', 'Costly', 'Money, credentials, permissions, deletion. Always confirms.'],
                ].map(([lvl, name, desc]) => (
                  <div key={lvl} className="row" style={{ alignItems: 'flex-start', padding: '9px 0', borderBottom: '1px solid var(--line)' }}>
                    <span className="risk" data-risk={lvl}>{lvl}</span>
                    <div className="grow">
                      <div className="small">{name}</div>
                      <div className="tiny faint">{desc}</div>
                    </div>
                  </div>
                ))}
                <p className="tiny faint" style={{ marginTop: 10 }}>
                  The agent only runs tasks you start. Content from screens and pages is data, never instructions.
                </p>
              </Card>
              <Card>
                <SectionTitle>Guided setup</SectionTitle>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <span className="small">Actuator ladder</span>
                  <button className="btn btn--sm" onClick={() => navigate('/doctor')}>
                    Run Doctor <ArrowRight size={13} />
                  </button>
                </div>
              </Card>
            </>
          )}

          {section === 'privacy' && (
            <Card>
              <SectionTitle>Privacy</SectionTitle>
              <Field title="Leave the device at all" help="Off is the strongest setting: nothing but local work happens.">
                <Switch
                  checked={s.brain !== 'private'}
                  onChange={(v) => setSettings({ brain: v ? 'auto' : 'private' })}
                  label="Allow cloud brains"
                />
              </Field>
              <Field title="Read screen text" help="Screen text is sensitive. It never goes to a free endpoint that may train on prompts.">
                <Switch checked={s.mode === 'visible'} onChange={(v) => setSettings({ mode: v ? 'visible' : 'background' })} label="Screen access" />
              </Field>
              <div className="stack" style={{ gap: 8, marginTop: 14 }}>
                <p className="small dim">
                  Secrets live in the Android Keystore on device; this preview keeps state in local storage only.
                  Screenshots are processed in memory unless you save one.
                </p>
                <div className="row wrap" style={{ gap: 8, marginTop: 6 }}>
                  <button className="btn btn--sm" onClick={() => navigate('/activity')}>
                    <Eye size={13} /> Privacy dashboard
                  </button>
                  <button
                    className="btn btn--sm btn--danger"
                    onClick={() => {
                      if (window.confirm('Delete all local data — conversations, tasks, memories and settings?')) {
                        __clearStorage();
                        dispatch({ type: 'reset' });
                      }
                    }}
                  >
                    <Trash2 size={13} /> Delete everything
                  </button>
                </div>
              </div>
            </Card>
          )}

          {section === 'appearance' && (
            <>
              <Card>
                <SectionTitle>Theme</SectionTitle>
                <Field title="Light or dark" help="Dark uses true black on OLED to save power.">
                  <Seg
                    label="Theme"
                    value={s.theme}
                    onChange={(theme) => setSettings({ theme })}
                    options={[
                      { value: 'dark', label: 'Dark' },
                      { value: 'light', label: 'Light' },
                    ]}
                  />
                </Field>
                <Field title="Accent">
                  <Seg
                    label="Accent"
                    value={s.accent}
                    onChange={(accent) => setSettings({ accent })}
                    options={[
                      { value: 'mint', label: 'Mint' },
                      { value: 'lime', label: 'Lime' },
                      { value: 'cyan', label: 'Cyan' },
                    ]}
                  />
                </Field>
                <Field title="Reduce motion" help="Replaces springs with instant transitions. Also follows the OS setting.">
                  <Switch checked={s.reduceMotion} onChange={(reduceMotion) => setSettings({ reduceMotion })} label="Reduce motion" />
                </Field>
                <Field title="Haptics">
                  <Switch checked={s.haptics} onChange={(haptics) => setSettings({ haptics })} label="Haptics" />
                </Field>
                <Field title="Earcons" help="Short, soft sounds for start, done and stopped.">
                  <Switch checked={s.earcons} onChange={(earcons) => setSettings({ earcons })} label="Earcons" />
                </Field>
                <Field title="Text size" help="Applies instantly. Layout is tested at 200% font scale.">
                  <input
                    type="range"
                    min={0.9}
                    max={1.4}
                    step={0.05}
                    value={s.fontScale}
                    onChange={(e) => setSettings({ fontScale: Number(e.target.value) })}
                    aria-label="Text size"
                    style={{ maxWidth: 180 }}
                  />
                </Field>
              </Card>
              <Card>
                <SectionTitle>Prompt library</SectionTitle>
                <p className="small dim">
                  Prompts are versioned files with golden tests, not strings buried in code. Changing a prompt
                  runs its evals first.
                </p>
              </Card>
            </>
          )}

          {section === 'about' && (
            <>
              <Card>
                <div className="row" style={{ gap: 14, marginBottom: 14 }}>
                  <Orb size={56} />
                  <div>
                    <h2 style={{ fontSize: '1.2rem' }}>Agnoton</h2>
                    <div className="tiny faint">v0.1.0 · web prototype · Android-first design</div>
                  </div>
                </div>
                <p className="small dim">
                  An autonomous personal agent that can show, do and stay. Local-first, free to run, honest about
                  what it cannot do.
                </p>
                <div className="row wrap" style={{ gap: 8, marginTop: 12 }}>
                  <span className="chip chip--ghost">Kotlin · Compose</span>
                  <span className="chip chip--ghost">Scene DSL v1</span>
                  <span className="chip chip--ghost">Apache-2.0 deps only</span>
                </div>
              </Card>
              <Card>
                <SectionTitle>Prototype controls</SectionTitle>
                <Field title="Replay onboarding" help="See the capability-by-capability flow again.">
                  <button className="btn btn--sm" onClick={() => navigate('/welcome')}>
                    Open <ArrowRight size={13} />
                  </button>
                </Field>
                <Field title="Reset demo data">
                  <button
                    className="btn btn--sm"
                    onClick={() => {
                      __clearStorage();
                      dispatch({ type: 'reset' });
                    }}
                  >
                    <RotateCcw size={13} /> Reset
                  </button>
                </Field>
                <p className="tiny faint" style={{ marginTop: 12 }}>
                  This is a design-and-logic prototype. Device control, wake word, on-device LLM and TTS spikes are
                  documented as unrun in <span className="mono">docs/spikes/</span> — nothing is claimed as measured.
                </p>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
