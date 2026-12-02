import {
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  Layers,
  Menu,
  Mic,
  Pencil,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { Markdown } from '../components/Markdown';
import { Orb } from '../components/Orb';
import { SceneSvg } from '../components/CanvasStage';
import { RiskBadge } from '../components/ui';
import { route } from '../lib/agent';
import { buildExplainer } from '../lib/explainers';
import { formatRelative, useStore } from '../lib/store';
import type { Message } from '../lib/types';
import type { AudioState } from '../lib/useVoice';

interface VoiceCtx {
  state: AudioState;
  startListening: () => void;
  stop: () => void;
  speak: (t: string, o?: { rate?: number }) => boolean;
  supported: boolean;
  error: string | null;
}

const SLEEP = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

export function Chat() {
  const { state, activeConversation, dispatch, logAction } = useStore();
  const navigate = useNavigate();
  const voice = useOutletContext<VoiceCtx>();
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [params, setParams] = useSearchParams();
  const [renameValue, setRenameValue] = useState('');
  const cancelled = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const timers = useRef<number[]>([]);

  const pendingDraft = (() => {
    try {
      return sessionStorage.getItem('agnoton.draft');
    } catch {
      return null;
    }
  })();

  useEffect(() => {
    if (pendingDraft) {
      try {
        sessionStorage.removeItem('agnoton.draft');
      } catch {
        /* ignore */
      }
      setInput(pendingDraft);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingDraft]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [activeConversation?.messages.length, activeConversation?.messages]);

  // Deep link: /chat?q=… — used by the canvas (“go deeper”, “ask about this”).
  const autoSent = useRef(false);
  useEffect(() => {
    const q = params.get('q');
    if (!q || autoSent.current) return;
    autoSent.current = true;
    setParams({}, { replace: true });
    void send(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setHistoryOpen(false);
        setRenaming(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const messages = activeConversation?.messages ?? [];
  const filtered = state.conversations.filter((c) =>
    c.title.toLowerCase().includes(search.toLowerCase()),
  );
  const pinned = filtered.filter((c) => c.pinned);
  const rest = filtered.filter((c) => !c.pinned);

  async function streamInto(conversationId: string, messageId: string, full: string) {
    cancelled.current = false;
    const words = full.split(/(\s+)/);
    let acc = '';
    for (let i = 0; i < words.length; i++) {
      if (cancelled.current) return false;
      acc += words[i];
      if (i % 2 === 0 || i === words.length - 1) {
        dispatch({
          type: 'updateMessage',
          conversationId,
          id: messageId,
          patch: { content: acc, streaming: true },
        });
        await SLEEP(i % 6 === 0 ? 26 : 16);
      }
    }
    return true;
  }

  async function send(raw: string) {
    const text = raw.trim();
    if (!text || busy) return;
    setInput('');
    setBusy(true);
    voice.stop();

    const conversationId = activeConversation.id;
    const reply = route(text, {
      brain: state.settings.brain,
      memories: state.memories,
      wakeWord: state.settings.wakeWord,
    });

    const userId = `m-${Date.now()}`;
    const assistantId = `m-${Date.now() + 1}`;
    dispatch({
      type: 'addMessage',
      conversationId,
      message: { id: userId, role: 'user', content: text, createdAt: Date.now() },
    });
    dispatch({
      type: 'addMessage',
      conversationId,
      message: {
        id: assistantId,
        role: 'assistant',
        content: '',
        createdAt: Date.now(),
        streaming: true,
        badge: reply.badge,
      },
    });

    await SLEEP(420);
    const finished = await streamInto(conversationId, assistantId, reply.text);

    dispatch({
      type: 'updateMessage',
      conversationId,
      id: assistantId,
      patch: {
        content: finished ? reply.text : `${reply.text.slice(0, 80)}…\n\n*Stopped by you.*`,
        streaming: false,
        badge: finished ? reply.badge : 'stopped',
        visualTopic: finished ? reply.visualTopic : undefined,
        toolName: finished && reply.tool ? reply.tool.name : undefined,
        toolStatus: finished && reply.tool ? (reply.tool.needsApproval ? 'running' : 'done') : undefined,
      },
    });

    if (finished) {
      if (reply.tool) {
        logAction({
          label: reply.tool.name,
          detail: `${reply.tool.detail} · ${reply.tool.risk} · ${reply.leftDevice ? 'left the device' : 'on-device'}`,
          risk: reply.tool.risk,
          status: reply.tool.needsApproval ? 'pending' : 'success',
          leftDevice: reply.leftDevice,
        });
      }
      if (reply.task) {
        dispatch({
          type: 'addTask',
          task: {
            id: `t-${Date.now()}`,
            title: reply.task.title,
            dueAt: reply.task.dueAt,
            done: false,
            nudge: true,
            source: 'agent',
          },
        });
      }
      if (reply.memory) {
        dispatch({
          type: 'addMemory',
          memory: {
            id: `mem-${Date.now()}`,
            text: reply.memory.text,
            category: reply.memory.category,
            createdAt: Date.now(),
          },
        });
      }
      if (state.settings.ttsEnabled && reply.kind === 'explain') {
        voice.speak(reply.text.replace(/[*`#_]/g, '').slice(0, 320), { rate: state.settings.speechRate });
      }
    }

    setBusy(false);
    textareaRef.current?.focus();
  }

  function stop() {
    cancelled.current = true;
    voice.stop();
    setBusy(false);
  }

  function newChat() {
    dispatch({ type: 'newConversation', id: `c-${Date.now()}` });
    setHistoryOpen(false);
    setInput('');
    textareaRef.current?.focus();
  }

  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');

  return (
    <div className="page page--flush" style={{ padding: 0, maxWidth: 'none' }}>
      <div className="chat">
        <aside className={`history ${historyOpen ? 'history--open' : ''}`} aria-label="Conversations">
          <div className="history__head">
            <span className="small" style={{ fontWeight: 600 }}>Conversations</span>
            <div className="row" style={{ gap: 2 }}>
              <button className="icon-btn" onClick={() => setHistoryOpen(false)} aria-label="Close history" style={{ display: historyOpen ? 'grid' : 'none', width: 32, height: 32 }}>
                <X size={15} />
              </button>
              <button className="icon-btn" onClick={newChat} aria-label="New conversation" style={{ width: 32, height: 32 }}>
                <Plus size={17} />
              </button>
            </div>
          </div>

          <div className="row" style={{ padding: '0 4px 6px', gap: 6 }}>
            <Search size={14} className="faint" />
            <input
              className="text-input"
              style={{ padding: '6px 8px', fontSize: '0.8rem', border: 0, background: 'transparent' }}
              placeholder="Search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search conversations"
            />
          </div>

          <div style={{ overflowY: 'auto', flex: 1 }}>
            {pinned.length > 0 && <div className="history__group">Pinned</div>}
            {pinned.map((c) => (
              <ConversationRow
                key={c.id}
                id={c.id}
                title={c.title}
                pinned={c.pinned}
                active={c.id === activeConversation.id}
                renaming={renaming === c.id}
                renameValue={renameValue}
                onRenameChange={setRenameValue}
                onStartRename={() => {
                  setRenaming(c.id);
                  setRenameValue(c.title);
                }}
                onCommitRename={() => {
                  dispatch({ type: 'renameConversation', id: c.id, title: renameValue });
                  setRenaming(null);
                }}
                onSelect={() => {
                  dispatch({ type: 'selectConversation', id: c.id });
                  setHistoryOpen(false);
                }}
                onPin={() => dispatch({ type: 'pinConversation', id: c.id })}
                onDelete={() => dispatch({ type: 'deleteConversation', id: c.id })}
              />
            ))}
            {rest.length > 0 && <div className="history__group">Recent</div>}
            {rest.map((c) => (
              <ConversationRow
                key={c.id}
                id={c.id}
                title={c.title}
                pinned={c.pinned}
                active={c.id === activeConversation.id}
                renaming={renaming === c.id}
                renameValue={renameValue}
                onRenameChange={setRenameValue}
                onStartRename={() => {
                  setRenaming(c.id);
                  setRenameValue(c.title);
                }}
                onCommitRename={() => {
                  dispatch({ type: 'renameConversation', id: c.id, title: renameValue });
                  setRenaming(null);
                }}
                onSelect={() => {
                  dispatch({ type: 'selectConversation', id: c.id });
                  setHistoryOpen(false);
                }}
                onPin={() => dispatch({ type: 'pinConversation', id: c.id })}
                onDelete={() => dispatch({ type: 'deleteConversation', id: c.id })}
              />
            ))}
          </div>

          <button className="btn btn--sm" style={{ marginTop: 8 }} onClick={() => navigate('/memory')}>
            What I remember
          </button>
        </aside>

        <section className="chat__main">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px 0' }}>
            <button className="icon-btn" onClick={() => setHistoryOpen(true)} aria-label="Open conversation history" style={{ display: 'none' }}>
              <Menu size={18} />
            </button>
            <button className="btn btn--sm btn--ghost" onClick={() => setHistoryOpen(true)} aria-label="Conversations">
              <Menu size={14} /> History
            </button>
            <div className="grow" />
            {voice.error && <span className="chip chip--warn tiny">{voice.error}</span>}
            <span className="chip chip--ghost tiny">{activeConversation.messages.length} messages</span>
          </div>

          <div className="chat__scroll" ref={scrollRef} role="log" aria-live="polite" aria-label="Conversation">
            {messages.length === 0 && (
              <div className="chat__empty">
                <Orb size={84} state={voice.state === 'listening' ? 'listening' : 'idle'} />
                <h2>What should I look at?</h2>
                <p className="small dim">
                  I answer locally when the task is deterministic, and tell you honestly when it needs a cloud brain.
                </p>
                <div className="suggestions">
                  {[
                    'Explain photosynthesis',
                    'What is 18% of 4,800?',
                    'Remind me to call Amma at 8pm',
                    'What do you remember about me?',
                  ].map((s) => (
                    <button key={s} className="chip" onClick={() => send(s)}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, idx) => (
              <MessageRow
                key={m.id}
                message={m}
                isLastAssistant={m.id === lastAssistant?.id && idx === messages.length - 1}
                onRetry={() => lastUser && send(lastUser.content)}
                onOpenCanvas={() =>
                  m.visualTopic && navigate(`/canvas?topic=${encodeURIComponent(m.visualTopic)}`)
                }
              />
            ))}
          </div>

          <div className="composer-wrap">
            <form
              className="composer"
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
            >
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                placeholder={voice.state === 'listening' ? 'Listening…' : 'Message Agnoton — ask, or tell me to do it'}
                aria-label="Message"
                onChange={(e) => {
                  setInput(e.target.value);
                  e.target.style.height = 'auto';
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    send(input);
                  }
                }}
              />
              <button
                type="button"
                className="icon-btn"
                onClick={voice.startListening}
                aria-label={voice.state === 'listening' ? 'Stop listening' : 'Talk to Agnoton'}
                style={{ color: voice.state === 'listening' ? 'var(--accent-2)' : undefined }}
              >
                <Mic size={18} />
              </button>
              {busy ? (
                <button type="button" className="btn btn--icon" onClick={stop} aria-label="Stop generating">
                  <Square size={16} />
                </button>
              ) : (
                <button type="submit" className="btn btn--primary btn--icon" aria-label="Send" disabled={!input.trim()}>
                  <ArrowUp size={18} />
                </button>
              )}
            </form>
            <div className="composer__hint">
              <span>
                {state.settings.brain === 'private'
                  ? 'Private · on-device only'
                  : 'Auto · falls back to on-device if offline'}
              </span>
              <span>Enter to send · Shift+Enter for a new line</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function ConversationRow({
  id, title, active, pinned, renaming, renameValue,
  onSelect, onPin, onDelete, onStartRename, onCommitRename, onRenameChange,
}: {
  id: string;
  title: string;
  active: boolean;
  pinned: boolean;
  renaming: boolean;
  renameValue: string;
  onSelect: () => void;
  onPin: () => void;
  onDelete: () => void;
  onStartRename: () => void;
  onCommitRename: () => void;
  onRenameChange: (v: string) => void;
}) {
  return (
    <div className="row" style={{ gap: 0 }}>
      {renaming ? (
        <input
          className="text-input"
          style={{ margin: '2px 6px', fontSize: '0.82rem' }}
          value={renameValue}
          autoFocus
          onChange={(e) => onRenameChange(e.target.value)}
          onBlur={onCommitRename}
          onKeyDown={(e) => e.key === 'Enter' && onCommitRename()}
          aria-label={`Rename ${title}`}
        />
      ) : (
        <button className="history__item" data-active={active} onClick={onSelect} aria-current={active ? 'true' : undefined}>
          <span className="history__title">{title}</span>
          <span className="history__actions">
            <span
              role="button"
              tabIndex={0}
              className="icon-btn"
              style={{ width: 24, height: 24 }}
              aria-label={`Rename ${title}`}
              onClick={(e) => { e.stopPropagation(); onStartRename(); }}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); onStartRename(); } }}
            >
              <Pencil size={12} />
            </span>
            <span
              role="button"
              tabIndex={0}
              className="icon-btn"
              style={{ width: 24, height: 24 }}
              aria-label={pinned ? `Unpin ${title}` : `Pin ${title}`}
              onClick={(e) => { e.stopPropagation(); onPin(); }}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); onPin(); } }}
            >
              <Pin size={12} color={pinned ? 'var(--accent)' : undefined} />
            </span>
            <span
              role="button"
              tabIndex={0}
              className="icon-btn"
              style={{ width: 24, height: 24 }}
              aria-label={`Delete ${title}`}
              onClick={(e) => { e.stopPropagation(); onDelete(); }}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.stopPropagation(); onDelete(); } }}
            >
              <Trash2 size={12} />
            </span>
          </span>
        </button>
      )}
    </div>
  );
}

function MessageRow({
  message, isLastAssistant, onRetry, onOpenCanvas,
}: {
  message: Message;
  isLastAssistant: boolean;
  onRetry: () => void;
  onOpenCanvas: () => void;
}) {
  const isUser = message.role === 'user';
  const [copied, setCopied] = useState(false);
  const explainer = message.visualTopic ? buildExplainer(message.visualTopic) : null;

  return (
    <article className={`msg ${isUser ? 'msg--user' : 'msg--assistant'}`} aria-label={isUser ? 'You' : 'Agnoton'}>
      {!isUser && (
        <div className="msg__avatar" aria-hidden="true">
          {message.streaming ? <Orb size={20} state="thinking" /> : 'A'}
        </div>
      )}
      <div className="msg__body">
        <div className="msg__bubble">
          {message.streaming && !message.content && (
            <span className="typing" aria-label="Thinking">
              <i /><i /><i />
            </span>
          )}
          {message.content && <Markdown>{message.content}</Markdown>}
          {message.streaming && message.content && (
            <span className="typing" style={{ marginLeft: 6 }} aria-hidden="true">
              <i /><i /><i />
            </span>
          )}

          {explainer && !message.streaming && (
            <div className="canvas-inline">
              <div className="canvas-inline__head">
                <Layers size={13} color="var(--accent)" />
                <span className="grow truncate">{explainer.title}</span>
                <span className="tiny faint">{explainer.scenes.length} scenes</span>
                <button className="btn btn--sm btn--ghost" onClick={onOpenCanvas}>
                  Open <ArrowUpRight size={12} />
                </button>
              </div>
              <div className="canvas-inline__body">
                <SceneSvg scene={explainer.scenes[0]} interactive={false} />
              </div>
            </div>
          )}

          {message.toolName && (
            <div className="row wrap" style={{ marginTop: 10, gap: 6 }}>
              <span className="chip chip--ghost mono tiny">{message.toolName}</span>
              <span className="chip chip--ghost tiny">
                {message.toolStatus === 'running' ? 'waiting for approval' : 'verified'}
              </span>
              <RiskBadge risk={message.toolName === 'open_app' ? 'L1' : 'L0'} />
            </div>
          )}
        </div>

        <div className="msg__meta">
          <span>{formatRelative(message.createdAt)}</span>
          {message.badge && (
            <>
              <span>·</span>
              <span className="mono" style={{ color: message.badge.includes('T0') ? 'var(--accent)' : undefined }}>
                {message.badge}
              </span>
            </>
          )}
          {!message.streaming && (
            <>
              <span>·</span>
              <button
                className="icon-btn"
                style={{ width: 24, height: 24 }}
                aria-label="Copy message"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(message.content);
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 1400);
                  } catch {
                    setCopied(false);
                  }
                }}
              >
                {copied ? <Check size={12} /> : <Copy size={12} />}
              </button>
              {isLastAssistant && (
                <button className="icon-btn" style={{ width: 24, height: 24 }} aria-label="Retry" onClick={onRetry}>
                  <RotateCcw size={12} />
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </article>
  );
}
