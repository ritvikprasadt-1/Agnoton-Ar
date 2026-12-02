import { describe, expect, it } from 'vitest';
import { defaultSettings, initialState, reducer } from '../store';

describe('store reducer', () => {
  it('adds a message and derives the conversation title from the first user turn', () => {
    const next = reducer(initialState, {
      type: 'newConversation',
      id: 'c-new',
    });
    const withMessage = reducer(next, {
      type: 'addMessage',
      conversationId: 'c-new',
      message: { id: 'm1', role: 'user', content: 'Explain tides', createdAt: 1 },
    });
    const convo = withMessage.conversations.find((c) => c.id === 'c-new')!;
    expect(convo.messages).toHaveLength(1);
    expect(convo.title).toBe('Explain tides');
  });

  it('keeps a conversation when the active one is deleted', () => {
    const next = reducer(initialState, {
      type: 'deleteConversation',
      id: initialState.conversations[0].id,
    });
    expect(next.conversations.length).toBe(initialState.conversations.length - 1);
    expect(next.activeConversationId).toBe(next.conversations[0].id);
  });

  it('never leaves zero conversations', () => {
    let state = initialState;
    for (const c of initialState.conversations) {
      state = reducer(state, { type: 'deleteConversation', id: c.id });
    }
    expect(state.conversations.length).toBe(1);
  });

  it('merges settings without dropping defaults', () => {
    const next = reducer(initialState, { type: 'settings', patch: { brain: 'private' } });
    expect(next.settings.brain).toBe('private');
    expect(next.settings.theme).toBe(defaultSettings.theme);
    expect(next.tasks).toBe(initialState.tasks);
  });

  it('toggles, patches and deletes tasks', () => {
    const id = initialState.tasks[0].id;
    let s = reducer(initialState, { type: 'toggleTask', id });
    expect(s.tasks[0].done).toBe(!initialState.tasks[0].done);
    s = reducer(s, { type: 'updateTask', id, patch: { nudge: false } });
    expect(s.tasks[0].nudge).toBe(false);
    s = reducer(s, { type: 'deleteTask', id });
    expect(s.tasks.find((t) => t.id === id)).toBeUndefined();
  });

  it('approves a pending action and records the approval in the detail line', () => {
    const pending = initialState.actionLog.find((l) => l.status === 'pending')!;
    const next = reducer(initialState, { type: 'resolveLog', id: pending.id });
    const resolved = next.actionLog.find((l) => l.id === pending.id)!;
    expect(resolved.status).toBe('success');
    expect(resolved.detail).toMatch(/approved/);
  });

  it('caps the action log so storage cannot grow without bound', () => {
    let s = initialState;
    for (let i = 0; i < 80; i++) {
      s = reducer(s, {
        type: 'log',
        entry: { id: `x${i}`, label: 't', detail: 'd', risk: 'L0', status: 'success', createdAt: i, leftDevice: false },
      });
    }
    expect(s.actionLog.length).toBe(50);
  });

  it('keeps memory deletion immediate', () => {
    const id = initialState.memories[0].id;
    const next = reducer(initialState, { type: 'deleteMemory', id });
    expect(next.memories.find((m) => m.id === id)).toBeUndefined();
  });
});
