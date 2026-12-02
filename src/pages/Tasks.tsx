import { Bell, BellOff, CalendarClock, Check, Clock, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Card, Empty, SectionTitle } from '../components/ui';
import { parseWhen } from '../lib/agent';
import { formatClock, formatRelative, useStore } from '../lib/store';

export function Tasks() {
  const { state, dispatch } = useStore();
  const [draft, setDraft] = useState('');
  const [when, setWhen] = useState('');
  const now = Date.now();

  const open = state.tasks.filter((t) => !t.done);
  const overdue = open.filter((t) => t.dueAt && t.dueAt < now);
  const today = open.filter((t) => t.dueAt && t.dueAt >= now && t.dueAt < now + 86400000);
  const later = open.filter((t) => !t.dueAt || t.dueAt >= now + 86400000);
  const done = state.tasks.filter((t) => t.done);

  function add(e: React.FormEvent) {
    e.preventDefault();
    const title = draft.trim();
    if (!title) return;
    const dueAt = when.trim() ? parseWhen(when, new Date()) : null;
    dispatch({
      type: 'addTask',
      task: {
        id: `t-${Date.now()}`,
        title,
        dueAt,
        done: false,
        nudge: true,
        source: 'user',
      },
    });
    setDraft('');
    setWhen('');
  }

  return (
    <div className="page">
      <div className="row wrap" style={{ marginBottom: 18, gap: 10 }}>
        <div className="grow">
          <h1 style={{ fontSize: '1.6rem' }}>Timeline</h1>
          <p className="small dim">Everything you told me you would do. Nudges are local notifications.</p>
        </div>
        <span className="chip chip--accent">
          <Clock size={12} /> {overdue.length} overdue
        </span>
        <span className="chip">{open.length} open</span>
      </div>

      <Card glow style={{ marginBottom: 16 }}>
        <form onSubmit={add}>
          <div className="row wrap" style={{ gap: 8 }}>
            <input
              className="text-input grow"
              placeholder="What should I remember? e.g. Call the dentist"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              aria-label="New task"
              style={{ minWidth: 200 }}
            />
            <input
              className="text-input"
              placeholder="when — “tomorrow at 9”"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
              aria-label="When"
              style={{ maxWidth: 210 }}
            />
            <button className="btn btn--primary" type="submit">
              <Plus size={15} /> Add
            </button>
          </div>
          <p className="tiny faint" style={{ marginTop: 8 }}>
            Natural language works: “at 6pm”, “in 40 minutes”, “tomorrow”. Parsed on-device by the deterministic router.
          </p>
        </form>
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, alignItems: 'start' }}>
        <Card>
          <SectionTitle icon={<Bell size={12} />}>Overdue</SectionTitle>
          {overdue.length === 0 ? (
            <p className="small faint">Nothing slipped. Good.</p>
          ) : (
            overdue.map((t) => <TaskRow key={t.id} id={t.id} />)
          )}
        </Card>

        <Card>
          <SectionTitle icon={<CalendarClock size={12} />}>Next 24 hours</SectionTitle>
          {today.length === 0 ? (
            <p className="small faint">Clear until tomorrow.</p>
          ) : (
            today.map((t) => <TaskRow key={t.id} id={t.id} />)
          )}
        </Card>

        <Card>
          <SectionTitle>Later</SectionTitle>
          {later.length === 0 ? (
            <p className="small faint">No open-ended items.</p>
          ) : (
            later.map((t) => <TaskRow key={t.id} id={t.id} />)
          )}
        </Card>
      </div>

      <Card style={{ marginTop: 16 }}>
        <SectionTitle>Done</SectionTitle>
        {done.length === 0 ? (
          <Empty title="Nothing finished yet" body="Completed items stay here so you can see the evidence." />
        ) : (
          done.map((t) => <TaskRow key={t.id} id={t.id} />)
        )}
      </Card>

      <p className="tiny faint" style={{ marginTop: 16, textAlign: 'center' }}>
        {state.tasks.length} items · stored on-device · exportable
      </p>
    </div>
  );
}

function TaskRow({ id }: { id: string }) {
  const { state, dispatch } = useStore();
  const task = state.tasks.find((t) => t.id === id);
  if (!task) return null;
  return (
    <div className="task-row" data-done={task.done}>
      <button
        className="check"
        data-done={task.done}
        onClick={() => dispatch({ type: 'toggleTask', id })}
        aria-label={`Mark ${task.title} ${task.done ? 'not done' : 'done'}`}
      >
        <Check size={13} strokeWidth={3} />
      </button>
      <div className="grow">
        <div className="task-row__title">{task.title}</div>
        <div className="task-row__meta">
          {task.dueAt ? `${formatClock(task.dueAt)} · ${formatRelative(task.dueAt)}` : 'no date'}
          {task.source === 'agent' ? ' · from chat' : ''}
        </div>
      </div>
      <button
        className="icon-btn"
        style={{ width: 30, height: 30 }}
        aria-label={`${task.nudge ? 'Mute' : 'Unmute'} ${task.title}`}
        onClick={() => dispatch({ type: 'updateTask', id, patch: { nudge: !task.nudge } })}
      >
        {task.nudge ? <Bell size={14} color="var(--accent)" /> : <BellOff size={14} />}
      </button>
      <button
        className="icon-btn"
        style={{ width: 30, height: 30 }}
        aria-label={`Delete ${task.title}`}
        onClick={() => dispatch({ type: 'deleteTask', id })}
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}
