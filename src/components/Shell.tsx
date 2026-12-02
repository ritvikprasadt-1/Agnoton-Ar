import {
  Activity,
  CalendarClock,
  Eye,
  Layers,
  MessageSquare,
  Settings as SettingsIcon,
  Sparkles,
  Stethoscope,
  BrainCircuit,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../lib/store';
import { useVoice } from '../lib/useVoice';
import { Companion } from './Companion';
import { Orb } from './Orb';

const NAV = [
  { to: '/', label: 'Home', icon: Sparkles, title: 'Home' },
  { to: '/chat', label: 'Chat', icon: MessageSquare, title: 'Chat' },
  { to: '/canvas', label: 'Canvas', icon: Layers, title: 'Canvas' },
  { to: '/tasks', label: 'Timeline', icon: CalendarClock, title: 'Timeline' },
  { to: '/memory', label: 'Memory', icon: BrainCircuit, title: 'Memory' },
  { to: '/activity', label: 'Activity', icon: Activity, title: 'Activity' },
] as const;

const TITLES: Record<string, { title: string; sub: string; looking: string }> = {
  '/': { title: 'Home', sub: 'Everything in one place', looking: 'Home screen' },
  '/chat': { title: 'Chat', sub: 'Ask, or tell me to act', looking: 'This conversation' },
  '/canvas': { title: 'Canvas', sub: 'Explainers you can scrub and tap', looking: 'Canvas' },
  '/tasks': { title: 'Timeline', sub: 'What you said you would do', looking: 'Timeline' },
  '/memory': { title: 'Memory', sub: 'What I keep, on this device', looking: 'Memory' },
  '/activity': { title: 'Activity', sub: 'Every action, with evidence', looking: 'Action log' },
  '/settings': { title: 'Settings', sub: 'Brain, voice, trust, appearance', looking: 'Settings' },
  '/doctor': { title: 'Doctor', sub: 'What needs fixing, exactly', looking: 'Doctor' },
  '/welcome': { title: 'Welcome', sub: 'Capability by capability', looking: 'Onboarding' },
};

const BRAIN_LABEL: Record<string, string> = {
  auto: 'T1 · auto',
  fast: 'T1 · fast',
  smart: 'T2 · smart',
  private: 'T0 · on-device',
};

export function Shell() {
  const { state, setSettings } = useStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  const voice = useVoice((text) => {
    try {
      sessionStorage.setItem('agnoton.draft', text);
    } catch {
      /* ignore */
    }
    navigate('/chat');
  });

  const meta = useMemo(() => {
    if (location.pathname.startsWith('/canvas')) return TITLES['/canvas'];
    return TITLES[location.pathname] ?? TITLES['/'];
  }, [location.pathname]);

  useEffect(() => {
    const el = document.querySelector('.chat__scroll');
    const onScroll = () => setScrolled((el?.scrollTop ?? window.scrollY) > 8);
    onScroll();
    el?.addEventListener('scroll', onScroll);
    window.addEventListener('scroll', onScroll);
    return () => {
      el?.removeEventListener('scroll', onScroll);
      window.removeEventListener('scroll', onScroll);
    };
  }, [location.pathname]);

  const pendingCount = state.actionLog.filter((a) => a.status === 'pending').length;

  return (
    <div className="shell">
      <nav className="rail" aria-label="Primary">
        <div className="rail__brand" aria-hidden="true">
          <Orb size={26} />
        </div>
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className="rail__item">
            <Icon size={19} strokeWidth={1.8} />
            <span>{label}</span>
          </NavLink>
        ))}
        <div className="rail__spacer" />
        <NavLink to="/doctor" className="rail__item" aria-label="Doctor">
          <Stethoscope size={18} strokeWidth={1.8} />
          <span>Doctor</span>
        </NavLink>
        <NavLink to="/settings" className="rail__item" aria-label="Settings">
          <SettingsIcon size={18} strokeWidth={1.8} />
          <span>Settings</span>
        </NavLink>
      </nav>

      <div className="main">
        <header className={`topbar ${scrolled ? 'topbar--scrolled' : ''}`}>
          <div className="grow" style={{ minWidth: 0 }}>
            <div className="topbar__title">{meta.title}</div>
            <div className="topbar__sub truncate">{meta.sub}</div>
          </div>

          {state.settings.statusChip && (
            <div className="status-chip" title="What the agent is looking at, and which brain answered">
              <span className="status-chip__eye">
                <Eye size={12} />
              </span>
              <span className="truncate" style={{ maxWidth: 150 }}>
                {meta.looking}
              </span>
              <span className="dot" style={{ color: 'var(--accent)' }} />
              <span className="mono tiny" style={{ color: 'var(--accent)' }}>
                {BRAIN_LABEL[state.settings.brain]}
              </span>
            </div>
          )}

          <button
            className="icon-btn"
            onClick={() => navigate('/settings')}
            aria-label="Open settings"
          >
            <SettingsIcon size={18} />
          </button>
        </header>

        <Outlet context={voice} />
      </div>

      <nav className="tabbar" aria-label="Primary">
        {[NAV[0], NAV[1], NAV[2], NAV[3], { to: '/settings', label: 'More', icon: SettingsIcon }].map(
          ({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'} aria-label={label}>
              <Icon size={19} strokeWidth={1.8} />
              <span>{label}</span>
              {to === '/activity' && pendingCount > 0 && <span className="dot" />}
            </NavLink>
          ),
        )}
      </nav>

      {state.settings.onboardingComplete && (
        <Companion
          voiceState={voice.state}
          onStartListening={voice.startListening}
          onStop={() => {
            voice.stop();
            setSettings({ energy: Math.min(100, state.settings.energy + 1) });
            navigate('/activity');
          }}
        />
      )}
    </div>
  );
}
