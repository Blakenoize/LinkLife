import type { ReactElement } from 'react';

/** The LINKLIFE mark: a small creature resting inside a chain link. */
export function Logo({ size = 32 }: { size?: number }): ReactElement {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="logo-mark">
      <defs>
        <radialGradient id="logo-body" cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#f1e9ff" />
          <stop offset="55%" stopColor="#b79cff" />
          <stop offset="100%" stopColor="#6b4ee6" />
        </radialGradient>
        <linearGradient id="logo-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7ef3ff" />
          <stop offset="100%" stopColor="#d77bff" />
        </linearGradient>
      </defs>
      <rect x="5" y="14" width="54" height="36" rx="18" fill="none" stroke="url(#logo-ring)" strokeWidth="4" />
      <ellipse cx="32" cy="34" rx="15" ry="13.5" fill="url(#logo-body)" />
      <circle cx="26.5" cy="32" r="3" fill="#1b1340" />
      <circle cx="37.5" cy="32" r="3" fill="#1b1340" />
      <circle cx="25.6" cy="31" r="1" fill="#fff" />
      <circle cx="36.6" cy="31" r="1" fill="#fff" />
      <path d="M29 38.5q3 2.2 6 0" stroke="#1b1340" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M32 14.5l1.4 3.2 3.2 1.4-3.2 1.4L32 23.7l-1.4-3.2-3.2-1.4 3.2-1.4z" fill="#fff4c2" />
    </svg>
  );
}
