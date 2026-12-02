import type { ReactElement } from 'react';
import { Icon, type IconName } from './Icon';

interface StatBarProps {
  label: string;
  value: number;
  /** For hunger, low is good. */
  invert?: boolean;
  /** CSS colour class suffix: health | hunger | happiness | energy | evolution. */
  kind: 'health' | 'hunger' | 'happiness' | 'energy' | 'evolution';
  icon: IconName;
  /** Right-hand text (defaults to the value). */
  detail?: string;
}

export function StatBar({ label, value, invert, kind, icon, detail }: StatBarProps): ReactElement {
  const v = Math.round(Math.max(0, Math.min(100, value)));
  const good = invert ? 100 - v : v;
  const warn = good < 25;
  return (
    <div className={`stat stat-${kind} ${warn ? 'stat-warn' : ''}`}>
      <span className="stat-icon" aria-hidden="true">
        <Icon name={icon} size={18} />
      </span>
      <div className="stat-body">
        <div className="stat-head">
          <span>{label}</span>
          <span className="stat-value">{detail ?? v}</span>
        </div>
        <div className="stat-track" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={v}>
          <div className="stat-fill" style={{ width: `${v}%` }} />
        </div>
      </div>
    </div>
  );
}
