import { buildExplainer } from './explainers';
import type { BrainMode, MemoryItem } from './types';

export type IntentKind =
  | 'greeting'
  | 'time'
  | 'math'
  | 'reminder'
  | 'timer'
  | 'note'
  | 'open-app'
  | 'search'
  | 'explain'
  | 'remember'
  | 'recall'
  | 'privacy'
  | 'capabilities'
  | 'unknown';

export interface AgentReply {
  kind: IntentKind;
  text: string;
  badge: string;
  visualTopic?: string;
  tool?: { name: string; detail: string; risk: 'L0' | 'L1' | 'L2' | 'L3'; needsApproval?: boolean };
  task?: { title: string; dueAt: number | null };
  memory?: { text: string; category: MemoryItem['category'] };
  leftDevice: boolean;
  followups?: string[];
}

export interface AgentContext {
  brain: BrainMode;
  memories: MemoryItem[];
  userName?: string;
  now?: number;
  wakeWord: string;
}

const BADGE: Record<BrainMode, string> = {
  auto: 'T1 · auto',
  fast: 'T1 · fast',
  smart: 'T2 · smart',
  private: 'T0 · on-device',
};

/** Bounded, non-eval arithmetic over + - * / ^ ( ) % and decimals. */
export function evaluateArithmetic(input: string): number | null {
  const expr = input
    .replace(/(\d+(?:\.\d+)?)\s*%\s*(?:of|off)\s*/gi, '($1/100)*')
    .replace(/[×x]/g, '*')
    .replace(/÷/g, '/')
    .replace(/[−–]/g, '-')
    .replace(/,(?=\d{3}\b)/g, '')
    .replace(/\b(sqrt|sin|cos|tan|log|ln)\b/g, '')
    .replace(/[^0-9.+\-*/^()%\s]/g, ' ')
    .trim();
  if (!expr || !/\d/.test(expr) || !/[+\-*/^%]/.test(expr)) return null;
  if (expr.length > 120) return null;

  const tokens: string[] = [];
  const re = /\s*(\d*\.?\d+|\*\*|[+\-*/^%()])/g;
  let m: RegExpExecArray | null;
  let consumed = 0;
  while ((m = re.exec(expr))) {
    if (m.index !== consumed) return null;
    consumed = m.index + m[0].length;
    tokens.push(m[1]);
  }
  if (consumed !== expr.length || tokens.length === 0) return null;

  let i = 0;
  const peek = () => tokens[i];
  const eat = (t: string) => (tokens[i] === t ? (i++, true) : false);

  function primary(): number {
    if (eat('(')) {
      const v = expression();
      if (!eat(')')) throw new Error('paren');
      return v;
    }
    if (eat('-')) return -primary();
    if (eat('+')) return primary();
    const t = tokens[i++];
    if (t === undefined || !/^\d*\.?\d+$/.test(t)) throw new Error('number');
    return parseFloat(t);
  }
  function power(): number {
    const base = primary();
    if (eat('^') || eat('**')) return Math.pow(base, power());
    return base;
  }
  function term(): number {
    let v = power();
    for (;;) {
      if (eat('*')) v *= power();
      else if (eat('/')) {
        const d = power();
        if (d === 0) throw new Error('div0');
        v /= d;
      } else if (eat('%')) {
        const d = power();
        if (d === 0) throw new Error('div0');
        v %= d;
      } else break;
    }
    return v;
  }
  function expression(): number {
    let v = term();
    for (;;) {
      if (eat('+')) v += term();
      else if (eat('-')) v -= term();
      else break;
    }
    return v;
  }

  try {
    const out = expression();
    if (i !== tokens.length) return null;
    if (!Number.isFinite(out) || Math.abs(out) > 1e15) return null;
    return out;
  } catch {
    return null;
  }
}

function fmt(n: number): string {
  if (Number.isInteger(n)) return n.toLocaleString('en-IN');
  return Number(n.toFixed(6)).toLocaleString('en-IN', { maximumFractionDigits: 6 });
}

const timeRe = /(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i;

export function parseWhen(input: string, now = new Date()): number | null {
  const lower = input.toLowerCase();
  const base = new Date(now);

  if (/\bin\s+(\d+)\s*(min|minute|hour|hr|second|sec)s?\b/.test(lower)) {
    const m = lower.match(/\bin\s+(\d+)\s*(min|minute|hour|hr|second|sec)s?\b/)!;
    const n = Number(m[1]);
    const unit = m[2];
    const ms = unit.startsWith('min') ? 60000 : unit.startsWith('h') ? 3600000 : 1000;
    return base.getTime() + n * ms;
  }

  const isEvening = /\b(evening|tonight|night|pm)\b/.test(lower);
  const m = lower.match(/\b(?:at|by|around)?\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/);
  if (!m) {
    if (/\btomorrow\b/.test(lower)) {
      base.setDate(base.getDate() + 1);
      base.setHours(9, 0, 0, 0);
      return base.getTime();
    }
    return null;
  }
  let hour = Number(m[1]);
  const minute = m[2] ? Number(m[2]) : 0;
  if (hour > 23 || minute > 59) return null;
  const suffix = m[3]?.toLowerCase();
  if (suffix === 'pm' && hour < 12) hour += 12;
  if (suffix === 'am' && hour === 12) hour = 0;
  if (!suffix && isEvening && hour < 12) hour += 12;
  base.setHours(hour, minute, 0, 0);
  if (base.getTime() <= now.getTime() && !/\btomorrow\b/.test(lower)) {
    base.setDate(base.getDate() + 1);
  }
  if (/\btomorrow\b/.test(lower)) base.setDate(base.getDate() + 1);
  return base.getTime();
}

function clock(ts: number | null): string {
  if (!ts) return 'no date';
  return new Date(ts).toLocaleString('en-IN', {
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

const APP_ALIASES: Record<string, string> = {
  maps: 'com.google.android.apps.maps',
  whatsapp: 'com.whatsapp',
  gmail: 'com.google.android.gm',
  mail: 'com.google.android.gm',
  chrome: 'com.android.chrome',
  camera: 'com.google.android.GoogleCamera',
  photos: 'com.google.android.apps.photos',
  spotify: 'com.spotify.music',
  settings: 'com.android.settings',
  phone: 'com.google.android.dialer',
  messages: 'com.google.android.apps.messaging',
};

function cleanTopic(input: string): string {
  return input
    .replace(/^(hey\s+)?(agnoton|agni)[, ]*/i, '')
    .replace(/^(can you |could you |please |pls )/i, '')
    .replace(/^(explain|teach me about|tell me about|what is|what's|whats|how does|how do|why does|why do|show me)\s+/i, '')
    .replace(/\b(to me|for me)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function memoryLine(memories: MemoryItem[]): string {
  if (memories.length === 0) return '';
  const top = memories.slice(0, 3).map((m) => `- ${m.text}`).join('\n');
  return `\n\nUsing what I remember:\n${top}`;
}

export function route(input: string, ctx: AgentContext): AgentReply {
  const raw = input.trim();
  const text = raw.toLowerCase();
  const now = ctx.now ?? Date.now();
  const badge = BADGE[ctx.brain];

  if (!raw) {
    return { kind: 'unknown', text: 'Say something and I will take it from there.', badge, leftDevice: false };
  }

  if (/^(hi|hey|hello|namaste|yo)\b/.test(text) && raw.length < 30) {
    const hour = new Date(now).getHours();
    const part = hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening';
    return {
      kind: 'greeting',
      text: `${part}. I'm here — local brain awake, **T0**, nothing sent anywhere.\n\nWhat should I do?`,
      badge: 'T0 · on-device',
      leftDevice: false,
      followups: ['Explain how a transformer works', 'What do you remember about me?', 'Remind me to stretch at 6pm'],
    };
  }

  if (/\b(what time|current time|what'?s the time|today'?s date|what day)\b/.test(text)) {
    const d = new Date(now);
    return {
      kind: 'time',
      text: `It's **${d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}** on ${d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}.\n\nThat answer came from the device clock — no network, no model.`,
      badge: 'T0 · deterministic',
      leftDevice: false,
    };
  }

  const mathCandidate = raw
    .replace(/^(what(?:'s| is)|calculate|compute|solve|how much is|how many is)\s*/i, '')
    .replace(/[?=]+\s*$/, '')
    .trim();
  const looksLikeMath =
    /\d/.test(mathCandidate) &&
    (/[+\-*/^%×÷]/.test(mathCandidate) || /%\s*of\b/i.test(mathCandidate)) &&
    !/\b(explain|why|how does|how do|remind|timer|open|search)\b/i.test(text);
  if (looksLikeMath) {
    const out = evaluateArithmetic(mathCandidate);
    if (out !== null) {
      return {
        kind: 'math',
        text: `**${fmt(out)}**\n\nComputed locally by the deterministic engine — the model never does arithmetic it can get wrong.`,
        badge: 'T0 · deterministic',
        leftDevice: false,
        tool: { name: 'calculator', detail: raw.slice(0, 80), risk: 'L0' },
      };
    }
  }

  if (/\b(remind me|reminder|nudge me)\b/.test(text)) {
    const due = parseWhen(raw, new Date(now));
    const title = raw
      .replace(/^.*?\b(remind me|reminder|nudge me)\b\s*(to|about|that)?\s*/i, '')
      .replace(/\b(at|by|around|in)\s+\d{1,2}(:\d{2})?\s*(am|pm)?\b.*$/i, '')
      .replace(/\b(in\s+\d+\s*(min|minute|hour|hr|second|sec)s?)\b.*$/i, '')
      .replace(/\b(tomorrow|tonight|today)\b/gi, '')
      .trim();
    const cleanTitle = title.replace(/[.,]$/, '') || 'the thing you mentioned';
    return {
      kind: 'reminder',
      text: due
        ? `Set. I'll nudge you **${clock(due)}** — “${cleanTitle}”.\n\nIt's stored on the device, so it fires in airplane mode too.`
        : `I can set that — when? Try “remind me to ${cleanTitle} at 6pm” or “in 40 minutes”.`,
      badge: 'T0 · deterministic',
      leftDevice: false,
      task: due ? { title: cleanTitle, dueAt: due } : { title: cleanTitle, dueAt: null },
      tool: { name: 'reminder.create', detail: cleanTitle, risk: 'L1' },
    };
  }

  if (/\b(set (a )?timer|timer for|countdown)\b/.test(text)) {
    const mins = Number(text.match(/(\d+)\s*(min|minute)/)?.[1] ?? text.match(/(\d+)\s*(hour|hr)/)?.[1] ?? '5');
    const due = now + (/hour|hr/.test(text) ? mins * 3600000 : mins * 60000);
    return {
      kind: 'timer',
      text: `Timer running — **${mins} ${/hour|hr/.test(text) ? 'hour' : 'minute'}**. I'll surface a notification and speak when it ends.\n\nOffline, no model call.`,
      badge: 'T0 · deterministic',
      leftDevice: false,
      task: { title: `Timer · ${mins} ${/hour|hr/.test(text) ? 'hour' : 'min'}`.replace('min', 'minute'), dueAt: due },
      tool: { name: 'alarm.set', detail: `${mins}m`, risk: 'L1' },
    };
  }

  if (/\bwhat do you remember|my memory|what do you know about me\b/.test(text)) {
    const list = ctx.memories.length
      ? ctx.memories.map((m) => `- ${m.text}`).join('\n')
      : 'Nothing yet — say “remember that …” and I will keep it locally.';
    return {
      kind: 'recall',
      text: `I have **${ctx.memories.length}** things stored, all on this device:\n\n${list}\n\nNothing here is synced. Delete any line and it's gone.`,
      badge: 'T0 · on-device',
      leftDevice: false,
    };
  }

  if (/\b(remember|note that|save that|keep in mind)\b/.test(text)) {
    const fact = raw.replace(/^.*?\b(remember|note that|save that|keep in mind)\b\s*(that\s+)?/i, '').trim();
    if (fact.length > 3) {
      const category: MemoryItem['category'] = /\b(prefers?|likes?|hates?|always|never)\b/i.test(fact)
        ? 'preference'
        : /\b(routine|every|daily|morning)\b/i.test(fact)
          ? 'routine'
          : 'fact';
      return {
        kind: 'remember',
        text: `Saved to local memory: “${fact}”.\n\nYou can see and delete it any time in **Memory**.`,
        badge: 'T0 · on-device',
        leftDevice: false,
        memory: { text: fact, category },
        tool: { name: 'memory.write', detail: fact.slice(0, 60), risk: 'L1' },
      };
    }
  }

  if (/\b(open|launch|start)\s+(the\s+)?([a-z ]+)\b/.test(text) && !/^.*\bexplain\b/.test(text)) {
    const appMatch = text.match(/\b(?:open|launch|start)\s+(?:the\s+)?([a-z ]+?)(?:\s+and\b|\s+to\b|$)/);
    const name = (appMatch?.[1] ?? '').trim();
    const pkg = APP_ALIASES[name];
    const searchQuery = raw.match(/search(?:\s+for)?\s+(.+)$/i)?.[1]?.replace(/[.?]$/, '');
    if (pkg && searchQuery && /maps/i.test(name)) {
      return {
        kind: 'open-app',
        text: `That's a **deep link**, not UI driving: \`geo:0,0?q=${encodeURIComponent(searchQuery)}\` opens Maps on the search directly.\n\nStep 1 of the actuator ladder — an intent, no accessibility, no model.\n\n*The browser prototype can't hand this to Android, so the step is simulated.*`,
        badge: 'T0 · intent',
        leftDevice: false,
        tool: { name: 'open_app + deep_link', detail: `geo:0,0?q=${searchQuery}`, risk: 'L1' },
      };
    }
    if (pkg) {
      return {
        kind: 'open-app',
        text: `Opening **${name}** — package \`${pkg}\` resolved from the device's package visibility queries.\n\nThis is the actuator ladder step 1: a direct intent, no UI driving, no model call.\n\n*Preview builds cannot launch Android apps, so this is a simulated step.*`,
        badge: 'T0 · intent',
        leftDevice: false,
        tool: { name: 'open_app', detail: pkg, risk: 'L1' },
      };
    }
    if (name) {
      return {
        kind: 'open-app',
        text: `I don't have **${name}** in my resolvable list. I can:\n\n1. search installed apps by label, or\n2. search the web for it.\n\nWhich one?`,
        badge: 'T0 · intent',
        leftDevice: false,
        followups: ['Search the web for it'],
      };
    }
  }

  if (/\b(privacy|what leaves|tracking|data|permission)\b/.test(text)) {
    return {
      kind: 'privacy',
      text: `Here's the honest answer:\n\n- Chat right now runs **on-device / local** — this preview makes no network calls.\n- Screen reads stay in memory unless you save a screenshot.\n- Unless you pick a cloud brain, nothing is sent. When you do, the badge says **T1/T2** and the Activity log records it.\n- Memory, tasks and settings live in this browser's local storage, encrypted by the OS on a real device (Keystore-backed).\n\nOpen **Activity → Privacy** for the per-action breakdown.`,
      badge: 'T0 · on-device',
      leftDevice: false,
    };
  }

  if (/\b(what can you do|help|capabilities|who are you)\b/.test(text)) {
    return {
      kind: 'capabilities',
      text: `Three things, and I try not to overclaim any of them:\n\n**Show** — I compile animated, narrated explainers in a canvas you can scrub, tap and export.\n\n**Do** — I plan and run tool calls: open apps, read screens, type, browse, run commands. Every action is risk-labelled and logged; anything costly waits for you.\n\n**Stay** — wake word, floating companion, reminders and background tasks that survive being backgrounded.\n\nTry:`,
      badge,
      leftDevice: false,
      followups: ['Explain photosynthesis', 'Remind me to call Amma at 8pm', 'Open Maps and search for filter coffee'],
    };
  }

  if (/\b(translate|summari[sz]e|rewrite)\b/.test(text)) {
    return {
      kind: 'unknown',
      text: `That needs a language model. In this preview I'm running the deterministic router, so I can't fake the output.\n\nThe path in the real app: share sheet → text is redacted → routed to a no-training tier (**T2**) → streamed back into the same chat bubble. Set a **Brain** in Settings to see the badge change.`,
      badge,
      leftDevice: false,
    };
  }

  if (/\b(explain|teach|how does|how do|why does|why do|what is|what's|show me|tell me about|visuali[sz]e)\b/.test(text)) {
    const topic = cleanTopic(raw);
    const explainer = buildExplainer(topic);
    return {
      kind: 'explain',
      text: `${explainer.summary}\n\nI built **${explainer.scenes.length} scenes** for “${topic}” — they're open in the canvas. Scrub them, tap any element to ask about it, or export a PNG.${memoryLine(ctx.memories)}`,
      badge: ctx.brain === 'private' ? 'T0 · on-device' : 'T2 · gateway',
      visualTopic: topic,
      leftDevice: ctx.brain !== 'private',
      tool: { name: 'canvas_show', detail: `${explainer.scenes.length} scenes · ${topic}`, risk: 'L0' },
      followups: ['Go deeper', 'Quiz me', 'Slower narration'],
    };
  }

  if (/\b(search|look up|find|who is|browse)\b/.test(text)) {
    const q = raw.replace(/^.*?\b(search|look up|find|browse)\b\s*(for)?\s*/i, '').replace(/\b(who is|what is)\b\s*/i, '') || raw;
    return {
      kind: 'search',
      text: `I'd run this as a headless-browser task (actuator **D**):\n\n1. \`web_search("${q.slice(0, 70)}")\` → 3 candidate sources\n2. fetch and prune each page to a ~1,500-token DOM outline\n3. answer with inline citations\n\nThat needs the gateway or a network, and this preview has neither — so no result is invented.`,
      badge,
      leftDevice: true,
      tool: { name: 'web_search', detail: q.slice(0, 80), risk: 'L0', needsApproval: false },
    };
  }

  return {
    kind: 'unknown',
    text: `I parsed that as a general request, and I don't have a deterministic handler or a model for it here — so rather than invent an answer, here's what I *can* do with it:\n\n- **Explain it visually** (try “explain …”)\n- **Set a reminder** (try “remind me to … at 6pm”)\n- **Compute it** (try “what is 18% of 4,800”)\n\nIn the shipped app this falls through to **T1** through the gateway.`,
    badge,
    leftDevice: false,
    followups: [`Explain ${raw.slice(0, 40)}`, 'What can you do?'],
  };
}

export function titleFor(input: string): string {
  return input.replace(/\s+/g, ' ').trim().slice(0, 48) || 'New conversation';
}
