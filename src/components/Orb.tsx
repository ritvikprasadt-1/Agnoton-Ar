import clsx from 'clsx';
import type { CompanionLook } from '../lib/types';

export type OrbState = 'idle' | 'listening' | 'thinking' | 'acting' | 'speaking';

const SIZES = { small: 44, medium: 68, large: 104 } as const;

interface OrbProps {
  state?: OrbState;
  size?: keyof typeof SIZES | number;
  look?: CompanionLook;
  label?: string;
  className?: string;
}

/**
 * The living core. Pure CSS transforms so it holds 60 fps; the fluid layers are
 * decorative and hidden from assistive tech, which reads `label` instead.
 */
export function Orb({ state = 'idle', size = 'medium', look = 'core', label, className }: OrbProps) {
  const px = typeof size === 'number' ? size : SIZES[size];
  return (
    <div
      className={clsx('orb', `orb--${state}`, `orb--${look}`, className)}
      style={{ width: px, height: px }}
      role="img"
      aria-label={label ?? `Agnoton core, ${state}`}
    >
      <span className="orb__halo" aria-hidden="true" />
      {state !== 'idle' && <span className="orb__ring" aria-hidden="true" />}
      <span className="orb__core" aria-hidden="true" />
      <span className="orb__fluid" aria-hidden="true">
        <span className="orb__blob orb__blob--a" />
        <span className="orb__blob orb__blob--b" />
      </span>
      <span className="orb__sheen" aria-hidden="true" />
    </div>
  );
}
