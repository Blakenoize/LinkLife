/** Inline SVG icon set (no icon fonts, no external requests). */
import type { ReactElement } from 'react';

const PATHS = {
  feed: 'M12 3c2.5 0 4 1.6 4 3.5 0 .6-.1 1-.3 1.5 2.3.6 4.3 2.6 4.3 5.5 0 4.1-3.6 7.5-8 7.5s-8-3.4-8-7.5c0-2.9 2-4.9 4.3-5.5-.2-.5-.3-.9-.3-1.5C8 4.6 9.5 3 12 3zm-1 2.2c.2 1 .9 1.9 1.9 2.3',
  play: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM4.5 9.5c3 1.2 6 .8 8.7-1.4M8 20c.2-3.6 2-6.7 5.4-8.6 2.4-1.3 4.8-1.5 7-.9',
  sleep: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
  wake: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 1.5v2.5M12 20v2.5M1.5 12H4M20 12h2.5M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8',
  train: 'M13 2 4.5 13.5H11l-1 8.5L19.5 10H13l0-8z',
  pet: 'M12 20.5s-7.5-4.6-7.5-10.2C4.5 7.4 6.6 5.5 9 5.5c1.3 0 2.4.6 3 1.6.6-1 1.7-1.6 3-1.6 2.4 0 4.5 1.9 4.5 4.8 0 5.6-7.5 10.2-7.5 10.2z',
  share: 'M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7',
  copy: 'M9 9h10v12H9zM5 15V3h10',
  download: 'M12 3v12m0 0-4.5-4.5M12 15l4.5-4.5M4 19h16',
  upload: 'M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5M4 19h16',
  star: 'M12 3.2l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17.2l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  home: 'M12 3.5C7 3.5 3.5 7.6 3.5 12.3c0 4.3 3.6 8.2 8.5 8.2s8.5-3.9 8.5-8.2C20.5 7.6 17 3.5 12 3.5zM9 11h.01M15 11h.01M9.5 15c1.5 1.2 3.5 1.2 5 0',
  sanctuary: 'M3 11 12 4l9 7M5 10v10h14V10M10 20v-5h4v5',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H4.5c0 3 1.5 4.5 3.7 4.8M16 6h3.5c0 3-1.5 4.5-3.7 4.8M12 13v4m-4 3h8l-1-3H9z',
  settings: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm8.2 3.9-1.6-.4a6.8 6.8 0 0 0 0-1l1.6-.4-1.5-3.3-1.5.8a6.9 6.9 0 0 0-.8-.7l.4-1.6-3.4-1.2-.8 1.4h-1.2l-.8-1.4-3.4 1.2.4 1.6-.8.7-1.5-.8L3.8 10l1.6.4v1.2l-1.6.4 1.5 3.3 1.5-.8.8.7-.4 1.6 3.4 1.2.8-1.4h1.2l.8 1.4 3.4-1.2-.4-1.6.8-.7 1.5.8z',
  journey: 'M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11zm0-13.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
  dna: 'M7 3c0 6 10 6 10 12s-10 3-10 6M17 3c0 6-10 6-10 12s10 3 10 6M8.5 6h7M8.5 18h7M10 12h4',
  tree: 'M12 21v-6M12 15l-5-4M12 15l5-4M7 11V8M17 11V8M5.5 5h3v3h-3zM15.5 5h3v3h-3zM10.5 1.5h3',
  close: 'M6 6l12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  egg: 'M12 3c-3.6 0-6.5 5.2-6.5 9.5S8.4 21 12 21s6.5-4.2 6.5-8.5S15.6 3 12 3z',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3.5 9h17M3.5 15h17M12 3c-2.5 2.6-3.5 5.6-3.5 9s1 6.4 3.5 9c2.5-2.6 3.5-5.6 3.5-9s-1-6.4-3.5-9z',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01',
  pencil: 'M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4',
  back: 'M15 5l-7 7 7 7',
  book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5zm0 16a2 2 0 0 1 2-2h13v2H6M9 7h6M9 10.5h6',
  menu: 'M4 7h16M4 12h16M4 17h10',
  chevron: 'M9 6l6 6-6 6',
  sound: 'M4 10v4h4l5 4V6l-5 4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11',
  hunger: 'M7 3v8a2 2 0 0 0 2 2v8M5 3v5M9 3v5M16 21V3c2.5 1.5 3.5 4.5 3.5 8H16',
  smile: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8.5 14.5c2 2 5 2 7 0M9 9.5h.01M15 9.5h.01',
  bolt: 'M13 2 4.5 13.5H11l-1 8.5L19.5 10H13l0-8z',
  heart: 'M12 20.5s-7.5-4.6-7.5-10.2C4.5 7.4 6.6 5.5 9 5.5c1.3 0 2.4.6 3 1.6.6-1 1.7-1.6 3-1.6 2.4 0 4.5 1.9 4.5 4.8 0 5.6-7.5 10.2-7.5 10.2z',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 22, filled = false, label }: { name: IconName; size?: number; filled?: boolean; label?: string }): ReactElement {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={label ? undefined : true}
      role={label ? 'img' : undefined}
      aria-label={label}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
