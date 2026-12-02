import clsx from 'clsx';
import { Check } from 'lucide-react';
import type { ReactNode } from 'react';

export function Card({
  children,
  className,
  pad = true,
  glow = false,
  as: As = 'div',
  style,
}: {
  children: ReactNode;
  className?: string;
  pad?: boolean;
  glow?: boolean;
  as?: 'div' | 'section' | 'article';
  style?: React.CSSProperties;
}) {
  return (
    <As className={clsx('card', pad && 'card--pad', glow && 'card--glow', className)} style={style}>
      {children}
    </As>
  );
}

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className="switch"
      onClick={() => onChange(!checked)}
    />
  );
}

export function Seg<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Field({
  title,
  help,
  children,
}: {
  title: string;
  help?: string;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <div>
        <div className="field__label">{title}</div>
        {help && <div className="field__help">{help}</div>}
      </div>
      {children}
    </div>
  );
}

export function SectionTitle({ children, icon }: { children: ReactNode; icon?: ReactNode }) {
  return (
    <div className="section-title">
      {icon}
      {children}
    </div>
  );
}

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <div style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', color: 'var(--text-dim)' }}>{title}</div>
      <div className="small" style={{ maxWidth: '40ch' }}>{body}</div>
      {action}
    </div>
  );
}

export function RiskBadge({ risk }: { risk: 'L0' | 'L1' | 'L2' | 'L3' }) {
  const names = { L0: 'read-only', L1: 'reversible', L2: 'needs approval', L3: 'always confirm' };
  return (
    <span className="risk" data-risk={risk} title={names[risk]}>
      {risk} · {names[risk]}
    </span>
  );
}

export function CheckMark({ done }: { done: boolean }) {
  return <Check size={14} strokeWidth={3} />;
}
