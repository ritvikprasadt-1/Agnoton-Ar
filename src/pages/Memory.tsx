import { BrainCircuit, Download, Plus, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Card, SectionTitle } from '../components/ui';
import { formatRelative, useStore } from '../lib/store';
import type { MemoryItem } from '../lib/types';

const CATEGORY_LABEL: Record<MemoryItem['category'], string> = {
  preference: 'Preferences',
  fact: 'Facts',
  routine: 'Routines',
  person: 'People',
};

export function Memory() {
  const { state, dispatch } = useStore();
  const [draft, setDraft] = useState('');
  const [category, setCategory] = useState<MemoryItem['category']>('fact');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | MemoryItem['category']>('all');

  const items = state.memories.filter(
    (m) =>
      (filter === 'all' || m.category === filter) &&
      m.text.toLowerCase().includes(query.toLowerCase()),
  );

  function add(e: React.FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    dispatch({
      type: 'addMemory',
      memory: { id: `mem-${Date.now()}`, text, category, createdAt: Date.now() },
    });
    setDraft('');
  }

  function exportAll() {
    const blob = new Blob(
      [JSON.stringify({ exportedAt: new Date().toISOString(), memories: state.memories }, null, 2)],
      { type: 'application/json' },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'agnoton-memory.json';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  return (
    <div className="page">
      <div className="row wrap" style={{ marginBottom: 18, gap: 10 }}>
        <div className="grow">
          <h1 style={{ fontSize: '1.6rem' }}>What I remember</h1>
          <p className="small dim">
            {state.memories.length} items, stored locally, injected into prompts within a token budget. Not synced.
          </p>
        </div>
        <button className="btn btn--sm" onClick={exportAll}>
          <Download size={14} /> Export
        </button>
      </div>

      <Card style={{ marginBottom: 16 }}>
        <form onSubmit={add}>
          <div className="row wrap" style={{ gap: 8 }}>
            <input
              className="text-input grow"
              placeholder="Something I should keep in mind…"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              aria-label="New memory"
              style={{ minWidth: 200 }}
            />
            <select className="select" value={category} onChange={(e) => setCategory(e.target.value as MemoryItem['category'])} aria-label="Category">
              <option value="fact">fact</option>
              <option value="preference">preference</option>
              <option value="routine">routine</option>
              <option value="person">person</option>
            </select>
            <button className="btn btn--primary" type="submit">
              <Plus size={15} /> Save
            </button>
          </div>
        </form>
      </Card>

      <div className="row wrap" style={{ gap: 8, marginBottom: 14 }}>
        <div className="seg" role="group" aria-label="Filter memories">
          {(['all', 'preference', 'fact', 'routine', 'person'] as const).map((c) => (
            <button key={c} aria-pressed={filter === c} onClick={() => setFilter(c)}>
              {c === 'all' ? 'All' : CATEGORY_LABEL[c]}
            </button>
          ))}
        </div>
        <div className="grow" />
        <div className="row" style={{ gap: 6, maxWidth: 230 }}>
          <Search size={14} className="faint" />
          <input
            className="text-input"
            style={{ padding: '7px 10px', fontSize: '0.8rem' }}
            placeholder="Search memory"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search memory"
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 12 }}>
        {items.map((m) => (
          <Card key={m.id} pad={false} style={{ padding: 16 }}>
            <div className="row" style={{ marginBottom: 8 }}>
              <span className="chip chip--ghost tiny">{CATEGORY_LABEL[m.category].slice(0, -1)}</span>
              <div className="grow" />
              <span className="tiny faint">{formatRelative(m.createdAt)}</span>
              <button
                className="icon-btn"
                style={{ width: 28, height: 28 }}
                onClick={() => dispatch({ type: 'deleteMemory', id: m.id })}
                aria-label={`Delete memory: ${m.text}`}
              >
                <Trash2 size={13} />
              </button>
            </div>
            <p className="small">{m.text}</p>
          </Card>
        ))}
        {items.length === 0 && (
          <Card>
            <div className="empty">
              <BrainCircuit size={22} />
              <div className="small">Nothing matches. That is a valid answer.</div>
            </div>
          </Card>
        )}
      </div>

      <Card style={{ marginTop: 16 }}>
        <SectionTitle>How this is used</SectionTitle>
        <div className="stack" style={{ gap: 8 }}>
          <p className="small dim">
            Memories are injected into the prompt as a compact block, capped at 400 tokens. Anything unused for
            60 days is offered for pruning.
          </p>
          <p className="small dim">
            Full-text search runs on SQLite FTS in the shipped app; embeddings stay on-device. Deleting an item
            here removes it immediately — there is no hidden copy.
          </p>
        </div>
      </Card>
    </div>
  );
}
