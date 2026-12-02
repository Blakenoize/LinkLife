import type { ReactElement } from 'react';

interface StatBarProps {
  label: string;
  value: number;
  /** For hunger, low is good. */
  invert?: boolean;
  hue: number;
}

export function StatBar({ label, value, invert, hue }: StatBarProps): ReactElement {
  const v = Math.round(Math.max(0, Math.min(100, value)));
  const good = invert ? 100 - v : v;
  const warn = good < 25;
  return (
    <div className={`stat ${warn ? 'stat-warn' : ''}`}>
      <div className="stat-head">
        <span>{label}</span>
        <span className="stat-value">{v}</span>
      </div>
      <div className="stat-track" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={v}>
        <div className="stat-fill" style={{ width: `${v}%`, background: `linear-gradient(90deg, hsl(${hue} 80% 55%), hsl(${hue + 25} 90% 70%))` }} />
      </div>
    </div>
  );
}
