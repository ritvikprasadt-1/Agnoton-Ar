import {
  ArrowRight,
  CalendarClock,
  Check,
  CircleDashed,
  Hand,
  Layers,
  Mic,
  ShieldCheck,
  Sparkles,
  Square,
  Sun,
  Zap,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Orb } from '../components/Orb';
import { Card, RiskBadge, SectionTitle } from '../components/ui';
import { formatClock, formatRelative, useStore } from '../lib/store';
import { recipeCount } from '../lib/explainers';

export function Home() {
  const { state, resolveLog, dispatch } = useStore();
  const navigate = useNavigate();
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 5 ? 'Still awake' : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const upcoming = [...state.tasks]
    .filter((t) => !t.done)
    .sort((a, b) => (a.dueAt ?? 0) - (b.dueAt ?? 0))
    .slice(0, 4);
  const pending = state.actionLog.filter((l) => l.status === 'pending');
  const overdue = state.tasks.filter((t) => !t.done && t.dueAt && t.dueAt < Date.now());

  function ask(text: string) {
    try {
      sessionStorage.setItem('agnoton.draft', text);
    } catch {
      /* ignore */
    }
    navigate('/chat');
  }

  return (
    <div className="page">
      <section className="hero">
        <div className="hero__grid">
          <div>
            <div className="hero__eyebrow">
              <span className="dot" /> local brain · online
            </div>
            <h1>
              {greeting}.
              <br />
              I can <em>show</em>, <em>do</em> and <em>stay</em>.
            </h1>
            <p>
              {pending.length > 0
                ? `One thing needs your say-so before I continue. Everything else is handled.`
                : overdue.length > 0
                  ? `${overdue.length} thing${overdue.length > 1 ? 's' : ''} slipped past its time. Want to reschedule?`
                  : 'Nothing needs you right now. I am listening, locally, and nothing leaves this device unless you say so.'}
            </p>

            <div className="row wrap" style={{ marginTop: 18 }}>
              <button className="btn btn--primary" onClick={() => ask('Explain how a transformer works')}>
                <Sparkles size={16} /> Explain something
              </button>
              <button className="btn" onClick={() => navigate('/chat')}>
                <Mic size={16} /> Ask by voice
              </button>
              <button className="btn btn--ghost" onClick={() => navigate('/tasks')}>
                <CalendarClock size={16} /> Plan my day
              </button>
            </div>
          </div>

          <div className="hero__orb-wrap">
            <Orb size={168} state={pending.length ? 'acting' : 'idle'} label="Agnoton core" />
          </div>
        </div>

        <div className="row wrap" style={{ marginTop: 22, gap: 8 }}>
          <span className="chip chip--accent">
            <Zap size={12} /> {state.settings.energy} energy today
          </span>
          <span className="chip">
            <ShieldCheck size={12} /> {state.actionLog.filter((a) => a.status === 'success').length} actions logged
          </span>
          <span className="chip">
            <Layers size={12} /> {recipeCount()} explainer recipes offline
          </span>
          <span className="chip">
            <CircleDashed size={12} /> {state.memories.length} memories
          </span>
        </div>
      </section>

      <div className="grid-home">
        <div className="stack">
          <Card glow>
            <div className="row" style={{ marginBottom: 4 }}>
              <SectionTitle>Needs you</SectionTitle>
              <div className="grow" />
              {pending.length > 0 && <span className="chip chip--warn">{pending.length} waiting</span>}
            </div>

            {pending.length === 0 ? (
              <div className="row" style={{ padding: '8px 0', color: 'var(--text-dim)' }}>
                <Check size={16} color="var(--accent)" />
                <span className="small">Nothing is waiting on you. I will interrupt only if a mistake would be costly.</span>
              </div>
            ) : (
              pending.map((p) => (
                <div key={p.id} className="approval" style={{ marginTop: 10 }}>
                  <div className="approval__icon">
                    <Hand size={16} />
                  </div>
                  <div className="grow">
                    <div className="row" style={{ gap: 8 }}>
                      <strong style={{ fontSize: '0.9rem' }}>{p.label}</strong>
                      <RiskBadge risk={p.risk} />
                    </div>
                    <div className="small faint" style={{ marginTop: 2 }}>{p.detail}</div>
                    <div className="approval__actions">
                      <button className="btn btn--sm btn--primary" onClick={() => resolveLog(p.id)}>
                        Approve once
                      </button>
                      <button className="btn btn--sm">Always allow</button>
                      <button
                        className="btn btn--sm btn--ghost"
                        onClick={() =>
                          dispatch({
                            type: 'log',
                            entry: {
                              id: `deny-${Date.now()}`,
                              label: `Declined · ${p.label}`,
                              detail: 'You stopped this action. Nothing was sent.',
                              risk: p.risk,
                              status: 'blocked',
                              createdAt: Date.now(),
                              leftDevice: false,
                            },
                          })
                        }
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </Card>

          <Card>
            <div className="row" style={{ marginBottom: 12 }}>
              <SectionTitle>Quick actions</SectionTitle>
              <div className="grow" />
              <span className="tiny faint">deterministic first · no model call</span>
            </div>
            <div className="quick">
              <button className="quick__tile" onClick={() => ask('Explain photosynthesis')}>
                <Sparkles size={18} className="quick__icon" />
                <strong>Explain visually</strong>
                <span>Animated scenes with narration, offline</span>
              </button>
              <button className="quick__tile" onClick={() => ask('Remind me to stretch at 6pm')}>
                <CalendarClock size={18} className="quick__icon" />
                <strong>Set a reminder</strong>
                <span>Local alarm, fires in airplane mode</span>
              </button>
              <button className="quick__tile" onClick={() => ask('Open Maps and search for filter coffee')}>
                <Hand size={18} className="quick__icon" />
                <strong>Do it for me</strong>
                <span>Open an app, type, tap — with approval</span>
              </button>
              <button className="quick__tile" onClick={() => ask('What do you remember about me?')}>
                <BrainIcon />
                <strong>What I remember</strong>
                <span>Facts and preferences you can delete</span>
              </button>
            </div>
          </Card>

          <Card>
            <div className="row" style={{ marginBottom: 6 }}>
              <SectionTitle>Today</SectionTitle>
              <div className="grow" />
              <button className="btn btn--sm btn--ghost" onClick={() => navigate('/tasks')}>
                Open timeline <ArrowRight size={13} />
              </button>
            </div>
            {upcoming.length === 0 ? (
              <p className="small faint">Nothing scheduled. Say “remind me to…” and I will hold it.</p>
            ) : (
              upcoming.map((t) => (
                <div key={t.id} className="task-row" data-done={t.done}>
                  <button
                    className="check"
                    data-done={t.done}
                    onClick={() => dispatch({ type: 'toggleTask', id: t.id })}
                    aria-label={`Mark ${t.title} ${t.done ? 'not done' : 'done'}`}
                  >
                    <Check size={13} strokeWidth={3} />
                  </button>
                  <div className="grow">
                    <div className="task-row__title">{t.title}</div>
                    <div className="task-row__meta">
                      {t.dueAt ? `${formatClock(t.dueAt)} · ${formatRelative(t.dueAt)}` : 'no date'}
                      {t.source === 'agent' && ' · captured from chat'}
                    </div>
                  </div>
                  {t.dueAt && t.dueAt < Date.now() && <span className="chip chip--warn">due</span>}
                </div>
              ))
            )}
          </Card>
        </div>

        <div className="stack">
          <Card>
            <SectionTitle icon={<Sun size={12} />}>Morning briefing</SectionTitle>
            <p className="small dim" style={{ marginBottom: 10 }}>
              Three things, then nothing until something changes.
            </p>
            <div className="stack" style={{ gap: 10 }}>
              <div className="row">
                <span className="dot" style={{ color: 'var(--warn)' }} />
                <span className="small grow">Draft to Priya is waiting for approval</span>
                <span className="tiny faint">34m</span>
              </div>
              <div className="row">
                <span className="dot" style={{ color: 'var(--accent)' }} />
                <span className="small grow">Deep work starts at 9:30 — nudges muted</span>
                <span className="tiny faint">auto</span>
              </div>
              <div className="row">
                <span className="dot" style={{ color: 'var(--accent-2)' }} />
                <span className="small grow">Yesterday: 12 actions, 0 left the device</span>
                <span className="tiny faint">log</span>
              </div>
            </div>
            <button className="btn btn--sm btn--ghost" style={{ marginTop: 10, paddingLeft: 0 }} onClick={() => navigate('/activity')}>
              See the evidence <ArrowRight size={13} />
            </button>
          </Card>

          <Card>
            <SectionTitle>Energy</SectionTitle>
            <p className="tiny faint" style={{ marginBottom: 10 }}>
              The gateway's free tier, shown as a daily budget. Local answers cost nothing.
            </p>
            <div className="energy">
              <div className="energy__bar">
                <div className="energy__fill" style={{ width: `${state.settings.energy}%` }} />
              </div>
              <span className="mono tiny">{state.settings.energy}/100</span>
            </div>
            <div className="row" style={{ marginTop: 12 }}>
              <span className="chip chip--ghost">on-device: ∞</span>
              <span className="chip chip--ghost">T2 escalation: 4 left</span>
            </div>
          </Card>

          <Card>
            <SectionTitle>How I can act</SectionTitle>
            <div className="stack" style={{ gap: 10 }}>
              <CapabilityRow name="Intents & deep links" state="ready" note="always available" />
              <CapabilityRow name="Headless browser" state="ready" note="in-app, isolated" />
              <CapabilityRow name="Accessibility (visible)" state="off" note="needs enabling" />
              <CapabilityRow name="Shizuku (background)" state="off" note="needs setup" />
            </div>
            <button className="btn btn--sm btn--ghost" style={{ marginTop: 10, paddingLeft: 0 }} onClick={() => navigate('/doctor')}>
              Open Doctor to fix <ArrowRight size={13} />
            </button>
          </Card>

          <Card>
            <SectionTitle>Stop all</SectionTitle>
            <p className="tiny faint" style={{ marginBottom: 10 }}>
              One tap stops every running task. Also on the companion, and in the notification.
            </p>
            <button className="btn" style={{ width: '100%' }} onClick={() => navigate('/activity')}>
              <Square size={14} /> Stop everything
            </button>
          </Card>
        </div>
      </div>
    </div>
  );
}

function CapabilityRow({ name, state, note }: { name: string; state: 'ready' | 'off' | 'partial'; note: string }) {
  const color = state === 'ready' ? 'var(--accent)' : state === 'partial' ? 'var(--warn)' : 'var(--text-faint)';
  return (
    <div className="row">
      <span className="dot" style={{ color }} />
      <span className="small grow">{name}</span>
      <span className="tiny" style={{ color }}>{note}</span>
    </div>
  );
}

function BrainIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="quick__icon" aria-hidden="true">
      <path d="M12 5a3 3 0 1 0-5.9.7A3 3 0 0 0 4 9.5a3 3 0 0 0 1.5 5.2A3 3 0 0 0 12 18V5Z" />
      <path d="M12 5a3 3 0 1 1 5.9.7A3 3 0 0 1 20 9.5a3 3 0 0 1-1.5 5.2A3 3 0 0 1 12 18V5Z" />
    </svg>
  );
}
