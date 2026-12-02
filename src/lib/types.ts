export type BrainMode = 'auto' | 'fast' | 'smart' | 'private';
export type TrustLevel = 'cautious' | 'balanced' | 'autonomous';
export type AgentMode = 'background' | 'visible';
export type CompanionLook = 'core' | 'halo' | 'seed';
export type OrbSize = 'small' | 'medium' | 'large';
export type ThemeMode = 'dark' | 'light';

export interface Settings {
  theme: ThemeMode;
  accent: 'mint' | 'lime' | 'cyan';
  brain: BrainMode;
  trust: TrustLevel;
  mode: AgentMode;
  companionLook: CompanionLook;
  orbSize: OrbSize;
  reduceMotion: boolean;
  haptics: boolean;
  earcons: boolean;
  wakeWord: string;
  voiceName: string;
  speechRate: number;
  ttsEnabled: boolean;
  statusChip: boolean;
  secureHide: boolean;
  fontScale: number;
  onboardingComplete: boolean;
  energy: number;
  gatewayUrl: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: number;
  badge?: string;
  visualTopic?: string;
  toolName?: string;
  toolStatus?: 'running' | 'done' | 'failed';
  streaming?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  pinned: boolean;
  updatedAt: number;
}

export interface TaskItem {
  id: string;
  title: string;
  dueAt: number | null;
  done: boolean;
  nudge: boolean;
  source: 'user' | 'agent';
}

export interface MemoryItem {
  id: string;
  text: string;
  category: 'preference' | 'fact' | 'routine' | 'person';
  createdAt: number;
}

export interface ActionLog {
  id: string;
  label: string;
  detail: string;
  risk: 'L0' | 'L1' | 'L2' | 'L3';
  status: 'success' | 'blocked' | 'pending';
  createdAt: number;
  leftDevice: boolean;
}

export interface AppState {
  conversations: Conversation[];
  activeConversationId: string;
  tasks: TaskItem[];
  memories: MemoryItem[];
  actionLog: ActionLog[];
  settings: Settings;
}

export type SceneElementType =
  | 'rect'
  | 'circle'
  | 'ellipse'
  | 'line'
  | 'arrow'
  | 'path'
  | 'polygon'
  | 'polyline'
  | 'curve'
  | 'text'
  | 'latex'
  | 'node'
  | 'bar'
  | 'axis'
  | 'orbit'
  | 'wave'
  | 'helix'
  | 'array' | 'city'
  | 'mountain';

export interface SceneElement {
  id: string;
  type: SceneElementType;
  x?: number;
  y?: number;
  x2?: number;
  y2?: number;
  width?: number;
  height?: number;
  r?: number;
  rx?: number;
  ry?: number;
  points?: [number, number][];
  d?: string;
  text?: string;
  label?: string;
  values?: number[];
  color?: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  size?: number;
  opacity?: number;
  rounded?: number;
  dashed?: boolean;
  rotate?: number;
  delay?: number;
  pulse?: boolean;
}

export interface Scene {
  id: string;
  title: string;
  narration: string;
  camera: { x: number; y: number; zoom: number };
  elements: SceneElement[];
  highlight?: string[];
}

export interface Explainer {
  id: string;
  topic: string;
  title: string;
  summary: string;
  sources: { title: string; url: string }[];
  scenes: Scene[];
  createdAt: number;
}

export type SceneOp =
  | { op: 'scene'; id: string; title: string; camera?: { x: number; y: number; zoom: number } }
  | { op: 'add'; sceneId: string; element: SceneElement }
  | { op: 'update'; sceneId: string; id: string; patch: Partial<SceneElement> }
  | { op: 'remove'; sceneId: string; id: string }
  | { op: 'camera'; sceneId: string; camera: { x: number; y: number; zoom: number } }
  | { op: 'narrate'; sceneId: string; text: string; highlight?: string[] };