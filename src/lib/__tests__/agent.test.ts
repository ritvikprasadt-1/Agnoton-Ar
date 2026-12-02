import { describe, expect, it } from 'vitest';
import { evaluateArithmetic, parseWhen, route } from '../agent';
import type { MemoryItem } from '../types';

const ctx = {
  brain: 'auto' as const,
  memories: [] as MemoryItem[],
  wakeWord: 'Agnoton',
  now: new Date(2026, 11, 2, 9, 0, 0).getTime(), // local time, so the case is timezone-independent
};

describe('arithmetic engine', () => {
  it('respects precedence and parentheses', () => {
    expect(evaluateArithmetic('2 + 3 * 4')).toBe(14);
    expect(evaluateArithmetic('(2 + 3) * 4')).toBe(20);
    expect(evaluateArithmetic('2^10')).toBe(1024);
    expect(evaluateArithmetic('-3 + 1')).toBe(-2);
  });

  it('computes “x% of y” without trusting a model', () => {
    expect(evaluateArithmetic('18% of 4800')).toBe(864);
    expect(evaluateArithmetic('2.5% of 2000')).toBe(50);
    expect(evaluateArithmetic('4800 * 18 / 100')).toBe(864);
  });

  it('refuses division by zero and anything non-arithmetic', () => {
    expect(evaluateArithmetic('1 / 0')).toBeNull();
    expect(evaluateArithmetic('alert(1)')).toBeNull();
    expect(evaluateArithmetic('2 +')).toBeNull();
    expect(evaluateArithmetic('Math.max(1,2)')).toBeNull();
  });

  it('routes a percentage question through the deterministic path', () => {
    const r = route('What is 18% of 4,800?', ctx);
    expect(r.kind).toBe('math');
    expect(r.text).toContain('864');
  });

  it('does not eval arbitrary code', () => {
    expect(evaluateArithmetic('process.exit(1)')).toBeNull();
    expect(evaluateArithmetic('(()=>{return 2})()')).toBeNull();
  });
});

describe('time parsing', () => {
  const base = new Date(ctx.now);

  it('parses an explicit evening time', () => {
    const t = parseWhen('call Amma at 8pm', base);
    expect(t).not.toBeNull();
    expect(new Date(t!).getHours()).toBe(20);
  });

  it('parses "in N minutes"', () => {
    const t = parseWhen('stretch in 40 minutes', base);
    expect(t).toBe(base.getTime() + 40 * 60000);
  });

  it('rolls a past time to tomorrow', () => {
    const t = parseWhen('at 7am', base)!;
    expect(new Date(t).getDate()).toBe(base.getDate() + 1);
    expect(new Date(t).getHours()).toBe(7);
  });

  it('parses tomorrow', () => {
    const t = parseWhen('tomorrow', base)!;
    expect(new Date(t).getDate()).toBe(base.getDate() + 1);
  });

  it('returns null when there is no time at all', () => {
    expect(parseWhen('call the dentist', base)).toBeNull();
  });
});

describe('intent router', () => {
  it('answers the time deterministically without a model', () => {
    const r = route('what time is it?', ctx);
    expect(r.kind).toBe('time');
    expect(r.badge).toContain('deterministic');
    expect(r.leftDevice).toBe(false);
  });

  it('creates a reminder task with a parsed due date', () => {
    const r = route('remind me to stretch at 6pm', ctx);
    expect(r.kind).toBe('reminder');
    expect(r.task?.title).toBe('stretch');
    expect(r.task?.dueAt).toBeTruthy();
    expect(r.tool?.risk).toBe('L1');
  });

  it('builds an explainer and routes it through T2', () => {
    const r = route('explain how a transformer works', ctx);
    expect(r.kind).toBe('explain');
    expect(r.visualTopic).toMatch(/transformer/i);
    expect(r.badge).toContain('T2');
    expect(r.text).toMatch(/scenes/);
  });

  it('stays on-device when the brain is private', () => {
    const r = route('explain photosynthesis', { ...ctx, brain: 'private' });
    expect(r.badge).toContain('T0');
    expect(r.leftDevice).toBe(false);
  });

  it('saves a memory with a category', () => {
    const r = route('remember that I prefer short answers', ctx);
    expect(r.kind).toBe('remember');
    expect(r.memory?.category).toBe('preference');
    expect(r.memory?.text).toBe('I prefer short answers');
  });

  it('echoes memory back honestly, including when empty', () => {
    const empty = route('what do you remember about me?', ctx);
    expect(empty.text).toMatch(/Nothing yet/);
    const withMem: MemoryItem[] = [
      { id: '1', text: 'Lives in Bengaluru.', category: 'fact', createdAt: 0 },
    ];
    const r = route('what do you remember about me?', { ...ctx, memories: withMem });
    expect(r.text).toContain('Lives in Bengaluru.');
    expect(r.text).toContain('**1**');
  });

  it('resolves a known app package and admits the preview cannot launch it', () => {
    const r = route('open whatsapp', ctx);
    expect(r.kind).toBe('open-app');
    expect(r.tool?.detail).toBe('com.whatsapp');
    expect(r.text).toMatch(/simulated|Preview builds/);
  });

  it('turns a search phrase into a Maps deep link', () => {
    const r = route('Open Maps and search for filter coffee', ctx);
    expect(r.kind).toBe('open-app');
    expect(r.tool?.detail).toContain('geo:0,0?q=filter');
  });

  it('never invents a web answer without a network', () => {
    const r = route('who is Elon Musk?', ctx);
    expect(r.kind).toBe('search');
    expect(r.text).toMatch(/no result is invented/i);
  });

  it('falls back honestly on an unknown request', () => {
    const r = route('write me a sonnet about my landlord', ctx);
    expect(r.kind).toBe('unknown');
    expect(r.text).toMatch(/rather than invent an answer/);
    expect(r.followups?.length).toBeGreaterThan(0);
  });

  it('always reports the brain that answered', () => {
    for (const brain of ['auto', 'fast', 'smart', 'private'] as const) {
      const r = route('hello', { ...ctx, brain });
      expect(r.badge.length).toBeGreaterThan(0);
    }
  });
});
