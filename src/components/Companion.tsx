import { AnimatePresence, motion } from 'framer-motion';
import {
  Eye,
  Hand,
  Link2,
  Mic,
  MicOff,
  MoveRight,
  Square,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { formatRelative, useStore } from '../lib/store';
import type { AudioState } from '../lib/useVoice';
import { Orb } from './Orb';

const SIZES = { small: 46, medium: 66, large: 92 } as const;

export function Companion({ voiceState, onStartListening, onStop }: {
  voiceState: AudioState;
  onStartListening: () => void;
  onStop: () => void;
}) {
  const { state, resolveLog, setSettings } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [drag, setDrag] = useState({ x: 0, y: 0 });
  const [draft, setDraft] = useState('');
  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);
  const [dragging, setDragging] = useState(false);

  const pending = state.actionLog.filter((l) => l.status === 'pending');
  const activeTasks = state.tasks.filter((t) => !t.done && t.dueAt && t.dueAt - Date.now() < 1000 * 60 * 90);
  const orbState = voiceState === 'listening' ? 'listening' : voiceState === 'thinking' ? 'thinking' : voiceState === 'speaking' ? 'speaking' : 'idle';

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const size = SIZES[state.settings.orbSize];

  function pointerDown(e: React.PointerEvent) {
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    dragRef.current = { sx: e.clientX, sy: e.clientY, ox: drag.x, oy: drag.y, moved: false };
  }
  function pointerMove(e: React.PointerEvent) {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (Math.abs(dx) + Math.abs(dy) > 6) {
      d.moved = true;
      setDragging(true);
    }
    setDrag({
      x: Math.max(-window.innerWidth + 110, Math.min(20, d.ox + dx)),
      y: Math.max(-window.innerHeight + 190, Math.min(20, d.oy + dy)),
    });
  }
  function pointerUp() {
    const wasDrag = dragRef.current?.moved;
    dragRef.current = null;
    setDragging(false);
    if (!wasDrag) setOpen((o) => !o);
  }

  function send(text: string) {
    const t = text.trim();
    if (!t) return;
    try {
      sessionStorage.setItem('agnoton.draft', t);
    } catch {
      /* private mode — the input still routes through the URL below */
    }
    setOpen(false);
    setDraft('');
    navigate('/chat');
  }

  return (
    <div className="companion" style={{ transform: `translate(${drag.x}px, ${drag.y}px)` }}>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="quick-panel"
            role="dialog"
            aria-label="Agnoton quick panel"
          >
            <div className="quick-panel__head">
              <Orb size={30} state={orbState} look={state.settings.companionLook} label="Agnoton" />
              <div className="grow">
                <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>Agnoton</div>
                <div className="tiny faint">
                  {orbState === 'listening' ? 'listening…' : 'Looking at: Home · Agnoton'}
                </div>
              </div>
              <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Close panel">
                <X size={16} />
              </button>
            </div>
            <div className="quick-panel__body">
              <form
                className="row"
                onSubmit={(e) => {
                  e.preventDefault();
                  send(draft);
                }}
              >
                <input
                  className="text-input"
                  placeholder="Ask, or tell me to do something…"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  aria-label="Quick ask"
                  autoFocus
                />
                <button className="btn btn--primary btn--icon" type="submit" aria-label="Send">
                  <MoveRight size={18} />
                </button>
              </form>

              <div className="quick-panel__actions">
                <button className="quick-panel__action" onClick={onStartListening}>
                  <Mic size={16} />
                  Hold to talk
                </button>
                <button className="quick-panel__action" onClick={() => send('What am I looking at?')}>
                  <Eye size={16} />
                  Ask screen
                </button>
                <button className="quick-panel__action" onClick={() => navigate('/canvas')}>
                  <Link2 size={16} />
                  Explain
                </button>
              </div>

              {pending.length > 0 && (
                <div>
                  <div className="tiny faint" style={{ marginBottom: 6 }}>Waiting for you</div>
                  {pending.slice(0, 2).map((p) => (
                    <div key={p.id} className="row" style={{ padding: '6px 0' }}>
                      <Hand size={14} color="var(--warn)" />
                      <div className="grow small truncate">{p.label}</div>
                      <button
                        className="btn btn--sm btn--primary"
                        onClick={() => resolveLog(p.id)}
                        aria-label={`Approve ${p.label}`}
                      >
                        Approve
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {activeTasks.length > 0 && (
                <div>
                  <div className="tiny faint" style={{ marginBottom: 6 }}>Coming up</div>
                  {activeTasks.slice(0, 2).map((t) => (
                    <div key={t.id} className="row" style={{ padding: '4px 0' }}>
                      <span className="dot" style={{ color: 'var(--accent)' }} />
                      <div className="grow small truncate">{t.title}</div>
                      <span className="tiny faint">{formatRelative(t.dueAt ?? 0)}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="row" style={{ borderTop: '1px solid var(--line)', paddingTop: 10 }}>
                <button className="btn btn--sm btn--ghost" onClick={() => { onStop(); setOpen(false); }}>
                  <Square size={12} /> Stop all
                </button>
                <div className="grow" />
                <button
                  className="btn btn--sm btn--ghost"
                  onClick={() => setSettings({ statusChip: !state.settings.statusChip })}
                  aria-pressed={state.settings.statusChip}
                >
                  {state.settings.statusChip ? <Eye size={12} /> : <MicOff size={12} />}
                  Status chip
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        className="companion__orb"
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={pointerUp}
        onDoubleClick={() => send('What am I looking at?')}
        aria-label={open ? 'Close Agnoton quick panel' : 'Open Agnoton quick panel'}
        style={{ cursor: dragging ? 'grabbing' : 'grab' }}
      >
        <Orb size={size} state={orbState} look={state.settings.companionLook} label="Agnoton companion" />
      </button>
    </div>
  );
}
