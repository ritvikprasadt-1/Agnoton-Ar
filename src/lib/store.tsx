import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react';
import type {
  ActionLog,
  AppState,
  Conversation,
  MemoryItem,
  Message,
  Settings,
  TaskItem,
} from './types';

const STORAGE_KEY = 'agnoton.state.v1';

export const defaultSettings: Settings = {
  theme: 'dark',
  accent: 'mint',
  brain: 'auto',
  trust: 'balanced',
  mode: 'background',
  companionLook: 'core',
  orbSize: 'medium',
  reduceMotion: false,
  haptics: true,
  earcons: false,
  wakeWord: 'Agnoton',
  voiceName: 'Mira',
  speechRate: 1,
  ttsEnabled: true,
  statusChip: true,
  secureHide: true,
  fontScale: 1,
  onboardingComplete: true,
  energy: 82,
  gatewayUrl: 'https://brain.agnoton.app',
};

const now = Date.now();

const seedConversations: Conversation[] = [
  {
    id: 'c-welcome',
    title: 'Welcome to Agnoton',
    pinned: true,
    updatedAt: now - 1000 * 60 * 12,
    messages: [
      {
        id: 'm-1',
        role: 'assistant',
        content:
          "I'm **Agnoton** — I can *show*, *do* and *stay*.\n\nTry one of these:\n\n- `Explain how a transformer works`\n- `Remind me to stretch at 6pm`\n- `Open Maps and search for filter coffee near me`\n- `What do you remember about me?`\n\nI run local-first. Nothing leaves this device unless you choose a cloud brain.",
        createdAt: now - 1000 * 60 * 12,
        badge: 'T0 · on-device',
      },
    ],
  },
  {
    id: 'c-canvas',
    title: 'How a transformer works',
    pinned: false,
    updatedAt: now - 1000 * 60 * 60 * 5,
    messages: [
      {
        id: 'm-2',
        role: 'user',
        content: 'Explain how a transformer works',
        createdAt: now - 1000 * 60 * 60 * 5 - 4000,
      },
      {
        id: 'm-3',
        role: 'assistant',
        content:
          'Attention is a weighted lookup. Each token asks a question (**query**), every token advertises what it knows (**key** + **value**), and the answers get blended by how well they match.\n\nI built you a 4-scene explainer — open the canvas to scrub through it.',
        createdAt: now - 1000 * 60 * 60 * 5,
        badge: 'T2 · gateway',
        visualTopic: 'How a transformer works',
      },
    ],
  },
];

const seedTasks: TaskItem[] = [
  { id: 't-1', title: 'Stretch and look away from the screen', dueAt: now + 1000 * 60 * 45, done: false, nudge: true, source: 'user' },
  { id: 't-2', title: 'Send the rent split to Priya', dueAt: now + 1000 * 60 * 60 * 4, done: false, nudge: true, source: 'agent' },
  { id: 't-3', title: 'Renew the domain before it lapses', dueAt: now + 1000 * 60 * 60 * 26, done: false, nudge: false, source: 'user' },
  { id: 't-4', title: 'Book the dentist', dueAt: now - 1000 * 60 * 60 * 3, done: true, nudge: false, source: 'user' },
];

const seedMemories: MemoryItem[] = [
  { id: 'mem-1', text: 'Prefers answers in short, direct sentences — no preamble.', category: 'preference', createdAt: now - 1000 * 60 * 60 * 40 },
  { id: 'mem-2', text: 'Lives in Bengaluru (IST, UTC+5:30).', category: 'fact', createdAt: now - 1000 * 60 * 60 * 40 },
  { id: 'mem-3', text: 'Deep work block: 9:30–12:00 on weekdays. Do not nudge.', category: 'routine', createdAt: now - 1000 * 60 * 60 * 30 },
  { id: 'mem-4', text: 'Priya is a housemate; split bills over UPI.', category: 'person', createdAt: now - 1000 * 60 * 60 * 20 },
  { id: 'mem-5', text: 'Learning Rust, currently on ownership and borrow checking.', category: 'fact', createdAt: now - 1000 * 60 * 60 * 8 },
];

const seedLog: ActionLog[] = [
  { id: 'a-1', label: 'Read screen', detail: 'Axis Bank · 1 screen read, no fields captured', risk: 'L0', status: 'success', createdAt: now - 1000 * 60 * 3, leftDevice: false },
  { id: 'a-2', label: 'Search the web', detail: '“filter coffee near me” · 1 query · on-device', risk: 'L0', status: 'success', createdAt: now - 1000 * 60 * 22, leftDevice: false },
  { id: 'a-3', label: 'Draft message', detail: 'WhatsApp → Priya · held for approval', risk: 'L2', status: 'pending', createdAt: now - 1000 * 60 * 34, leftDevice: false },
  { id: 'a-4', label: 'Scene render', detail: 'How a transformer works · cached locally', risk: 'L0', status: 'success', createdAt: now - 1000 * 60 * 60 * 5, leftDevice: true },
];

export const initialState: AppState = {
  conversations: seedConversations,
  activeConversationId: 'c-welcome',
  tasks: seedTasks,
  memories: seedMemories,
  actionLog: seedLog,
  settings: defaultSettings,
};

type Action =
  | { type: 'newConversation'; id: string }
  | { type: 'selectConversation'; id: string }
  | { type: 'renameConversation'; id: string; title: string }
  | { type: 'pinConversation'; id: string }
  | { type: 'deleteConversation'; id: string }
  | { type: 'addMessage'; conversationId: string; message: Message }
  | { type: 'updateMessage'; conversationId: string; id: string; patch: Partial<Message> }
  | { type: 'settings'; patch: Partial<Settings> }
  | { type: 'addTask'; task: TaskItem }
  | { type: 'toggleTask'; id: string }
  | { type: 'updateTask'; id: string; patch: Partial<TaskItem> }
  | { type: 'deleteTask'; id: string }
  | { type: 'addMemory'; memory: MemoryItem }
  | { type: 'deleteMemory'; id: string }
  | { type: 'log'; entry: ActionLog }
  | { type: 'resolveLog'; id: string }
  | { type: 'hydrate'; state: AppState }
  | { type: 'reset' };

function mapConversations(
  state: AppState,
  fn: (c: Conversation) => Conversation,
): Conversation[] {
  return state.conversations.map((c) => (c.id === state.activeConversationId ? fn(c) : c));
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'hydrate':
      return action.state;
    case 'newConversation':
      return {
        ...state,
        activeConversationId: action.id,
        conversations: [
          { id: action.id, title: 'New conversation', messages: [], pinned: false, updatedAt: Date.now() },
          ...state.conversations,
        ],
      };
    case 'selectConversation':
      return { ...state, activeConversationId: action.id };
    case 'renameConversation':
      return {
        ...state,
        conversations: state.conversations.map((c) =>
          c.id === action.id ? { ...c, title: action.title.trim() || 'Untitled' } : c,
        ),
      };
    case 'pinConversation':
      return {
        ...state,
        conversations: state.conversations.map((c) =>
          c.id === action.id ? { ...c, pinned: !c.pinned } : c,
        ),
      };
    case 'deleteConversation': {
      const conversations = state.conversations.filter((c) => c.id !== action.id);
      if (conversations.length === 0) {
        return {
          ...state,
          conversations: [
            { id: 'c-empty', title: 'New conversation', messages: [], pinned: false, updatedAt: Date.now() },
          ],
          activeConversationId: 'c-empty',
        };
      }
      return {
        ...state,
        conversations,
        activeConversationId:
          state.activeConversationId === action.id ? conversations[0].id : state.activeConversationId,
      };
    }
    case 'addMessage':
      return {
        ...state,
        conversations: state.conversations.map((c) =>
          c.id === action.conversationId
            ? {
                ...c,
                updatedAt: Date.now(),
                title:
                  c.messages.length === 0 && action.message.role === 'user'
                    ? action.message.content.slice(0, 48)
                    : c.title,
                messages: [...c.messages, action.message],
              }
            : c,
        ),
      };
    case 'updateMessage':
      return {
        ...state,
        conversations: state.conversations.map((c) =>
          c.id === action.conversationId
            ? {
                ...c,
                messages: c.messages.map((m) => (m.id === action.id ? { ...m, ...action.patch } : m)),
              }
            : c,
        ),
      };
    case 'settings':
      return { ...state, settings: { ...state.settings, ...action.patch } };
    case 'addTask':
      return { ...state, tasks: [action.task, ...state.tasks] };
    case 'toggleTask':
      return {
        ...state,
        tasks: state.tasks.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t)),
      };
    case 'updateTask':
      return {
        ...state,
        tasks: state.tasks.map((t) => (t.id === action.id ? { ...t, ...action.patch } : t)),
      };
    case 'deleteTask':
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.id) };
    case 'addMemory':
      return { ...state, memories: [action.memory, ...state.memories] };
    case 'deleteMemory':
      return { ...state, memories: state.memories.filter((m) => m.id !== action.id) };
    case 'log':
      return { ...state, actionLog: [action.entry, ...state.actionLog].slice(0, 50) };
    case 'resolveLog':
      return {
        ...state,
        actionLog: state.actionLog.map((l) =>
          l.id === action.id ? { ...l, status: 'success', detail: `${l.detail} · approved` } : l,
        ),
      };
    case 'reset':
      return initialState;
    default:
      return state;
  }
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState;
    const parsed = JSON.parse(raw) as AppState;
    return {
      ...initialState,
      ...parsed,
      settings: { ...defaultSettings, ...parsed.settings },
    };
  } catch {
    return initialState;
  }
}

interface StoreValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
  activeConversation: Conversation;
  setSettings: (patch: Partial<Settings>) => void;
  logAction: (entry: Omit<ActionLog, 'id' | 'createdAt'>) => void;
  resolveLog: (id: string) => void;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);

  useEffect(() => {
    const t = window.setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        /* storage full — the session still works in memory */
      }
    }, 120);
    return () => window.clearTimeout(t);
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = state.settings.theme;
    root.dataset.accent = state.settings.accent;
    root.style.setProperty('--font-scale', String(state.settings.fontScale));
    root.dataset.motion = state.settings.reduceMotion ? 'reduced' : 'full';
  }, [state.settings.theme, state.settings.accent, state.settings.reduceMotion, state.settings.fontScale]);

  const setSettings = useCallback((patch: Partial<Settings>) => dispatch({ type: 'settings', patch }), []);
  const logAction = useCallback((entry: Omit<ActionLog, 'id' | 'createdAt'>) => {
    dispatch({ type: 'log', entry: { ...entry, id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, createdAt: Date.now() } });
  }, []);
  const resolveLog = useCallback((id: string) => dispatch({ type: 'resolveLog', id }), []);

  const activeConversation = useMemo(
    () => state.conversations.find((c) => c.id === state.activeConversationId) ?? state.conversations[0],
    [state.conversations, state.activeConversationId],
  );

  const value = useMemo(
    () => ({ state, dispatch, activeConversation, setSettings, logAction, resolveLog }),
    [state, activeConversation, setSettings, logAction, resolveLog],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

export function useSettings() {
  return useStore().state.settings;
}

export function formatRelative(ts: number, base = Date.now()): string {
  const diff = Math.round((ts - base) / 60000);
  const abs = Math.abs(diff);
  if (abs < 1) return 'now';
  if (abs < 60) return diff < 0 ? `${abs}m ago` : `in ${abs}m`;
  const hours = Math.round(abs / 60);
  if (hours < 24) return diff < 0 ? `${hours}h ago` : `in ${hours}h`;
  const days = Math.round(hours / 24);
  return diff < 0 ? `${days}d ago` : `in ${days}d`;
}

export function formatClock(ts: number): string {
  return new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function __clearStorage() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* noop */
  }
}
