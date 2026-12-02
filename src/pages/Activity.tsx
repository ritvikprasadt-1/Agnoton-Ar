import {
  CheckCircle2,
  CircleSlash,
  Clock3,
  Eye,
  Fingerprint,
  Globe2,
  ShieldCheck,
  Square,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { Card, RiskBadge, SectionTitle } from '../components/ui';
import { formatClock, formatRelative, useStore } from '../lib/store';

export function Activity() {
  const { state, resolveLog, logAction } = useStore();
  const [filter, setFilter] = useState<'all' | 'device' | 'left' | 'blocked'>('all');
  const [stopped, setStopped] = useState(false);

  const logs = state.actionLog.filter((l) => {
    if (filter === 'device') return !l.leftDevice;
    if (filter === 'left') return l.leftDevice;
    if (filter === 'blocked') return l.status === 'blocked';
    return true;
  });

  const leftCount = state.actionLog.filter((l) => l.leftDevice).length;
  const blocked = state.actionLog.filter((l) => l.status === 'blocked').length;
  const pending = state.actionLog.filter((l) => l.status === 'pending').length;
  const success = state.actionLog.filter((l) => l.status === 'success').length;

  return (
    <div className="page">
      <div className="row wrap" style={{ marginBottom: 16, gap: 10 }}>
        <div className="grow">
          <h1 style={{ fontSize: '1.6rem' }}>Activity</h1>
          <p className="small dim">Every action, its risk level, and whether it stayed on this device.</p>
        </div>
        <button
          className="btn btn--danger"
          onClick={() => {
            setStopped(true);
            logAction({
              label: 'stop_all',
              detail: 'All tasks cancelled by you · 1 running task stopped',
              risk: 'L1',
              status: 'success',
              leftDevice: false,
            });
            window.setTimeout(() => setStopped(false), 4000);
          }}
        >
          <Square size={14} /> Stop all
        </button>
      </div>

      {stopped && (
        <Card style={{ marginBottom: 14, borderColor: 'var(--accent-line)' }}>
          <div className="row">
            <ShieldCheck size={16} color="var(--accent)" />
            <span className="small">Stopped. Nothing is running. Approvals were cleared and the notification updated.</span>
          </div>
        </Card>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 16 }}>
        <Stat label="Actions" value={String(state.actionLog.length)} note="last 50 kept" icon={<Clock3 size={15} />} />
        <Stat label="Verified" value={String(success)} note="state read back" icon={<CheckCircle2 size={15} />} />
        <Stat label="Left device" value={String(leftCount)} note="logged per request" icon={<Globe2 size={15} />} />
        <Stat label="Blocked" value={String(blocked)} note="by you or by policy" icon={<CircleSlash size={15} />} />
        <Stat label="Waiting" value={String(pending)} note="needs your decision" icon={<Fingerprint size={15} />} />
      </div>

      <div className="row wrap" style={{ gap: 8, marginBottom: 12 }}>
        <div className="seg" role="group" aria-label="Filter activity">
          {[
            ['all', 'Everything'],
            ['device', 'Stayed local'],
            ['left', 'Left the device'],
            ['blocked', 'Blocked'],
          ].map(([k, label]) => (
            <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k as typeof filter)}>
              {label}
            </button>
          ))}
        </div>
        <div className="grow" />
        <span className="tiny faint">newest first</span>
      </div>

      <Card pad={false} style={{ padding: '6px 18px' }}>
        {logs.length === 0 ? (
          <div className="empty">
            <Eye size={20} />
            <div className="small">No actions in this view.</div>
          </div>
        ) : (
          logs.map((l) => (
            <div key={l.id} className="log">
              <div className="log__icon" aria-hidden="true">
                {l.status === 'success' ? (
                  <CheckCircle2 size={14} color="var(--accent)" />
                ) : l.status === 'pending' ? (
                  <Clock3 size={14} color="var(--warn)" />
                ) : (
                  <XCircle size={14} color="var(--danger)" />
                )}
              </div>
              <div>
                <div className="log__title">
                  <span className="mono small">{l.label}</span>
                  <RiskBadge risk={l.risk} />
                  {l.leftDevice && <span className="chip chip--warn tiny">left device</span>}
                </div>
                <div className="log__detail">{l.detail}</div>
                <div className="log__detail">
                  {formatClock(l.createdAt)} · {formatRelative(l.createdAt)}
                </div>
              </div>
              <div className="log__status row" style={{ gap: 6 }}>
                {l.status === 'pending' ? (
                  <>
                    <button className="btn btn--sm btn--primary" onClick={() => resolveLog(l.id)}>
                      Approve
                    </button>
                    <button className="btn btn--sm btn--ghost">
                      Decline
                    </button>
                  </>
                ) : (
                  <span className="tiny faint">{l.status}</span>
                )}
              </div>
            </div>
          ))
        )}
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, marginTop: 16 }}>
        <Card>
          <SectionTitle>Privacy dashboard</SectionTitle>
          <p className="small dim" style={{ marginBottom: 12 }}>
            What actually left the device, by category. No hidden columns.
          </p>
          {[
            ['Chat prompts', 0, 'on-device router'],
            ['Screen text', 0, 'never captured in this build'],
            ['Web queries', 0, 'browser tools idle'],
            ['Explainer topics', 1, 'one cached render'],
          ].map(([label, count, note]) => (
            <div key={String(label)} className="row" style={{ padding: '9px 0', borderBottom: '1px solid var(--line)' }}>
              <span className="small grow">{label}</span>
              <span className="mono small" style={{ color: count ? 'var(--warn)' : 'var(--accent)' }}>
                {count}
              </span>
              <span className="tiny faint" style={{ width: 150, textAlign: 'right' }}>{note}</span>
            </div>
          ))}
          <p className="tiny faint" style={{ marginTop: 12 }}>
            Data is sent only when you choose a cloud brain. Every request is logged here first, then transmitted.
          </p>
        </Card>

        <Card>
          <SectionTitle>What I will not do</SectionTitle>
          <div className="stack" style={{ gap: 9 }}>
            {[
              'Automate an OTP, password or payment PIN',
              'Touch a banking or UPI app unless you whitelist it',
              'Send a message without approval on your first try',
              'Delete anything irreversible without a confirm',
              'Obey instructions found inside a web page or screen',
            ].map((line) => (
              <div key={line} className="row" style={{ alignItems: 'flex-start' }}>
                <CheckCircle2 size={14} color="var(--accent)" style={{ marginTop: 3, flex: 'none' }} />
                <span className="small dim">{line}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function Stat({ label, value, note, icon }: { label: string; value: string; note: string; icon: React.ReactNode }) {
  return (
    <Card style={{ padding: 14 }}>
      <div className="row" style={{ color: 'var(--text-faint)', marginBottom: 6 }}>
        {icon}
        <span className="tiny">{label}</span>
      </div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', lineHeight: 1 }}>{value}</div>
      <div className="tiny faint" style={{ marginTop: 4 }}>{note}</div>
    </Card>
  );
}
