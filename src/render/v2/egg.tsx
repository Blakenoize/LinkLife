/** Genesis eggs. They hint at their DNA (shell tint, speckles) without revealing the creature or its rarity. */
import type { ReactElement, Ref } from 'react';
import { useId } from 'react';
import { PALETTES_V2 } from '../../core/genesis/catalog';
import { expressGenesis } from '../../core/genesis/genome';
import { createRng2 } from '../../core/genesis/rng';
import type { Genome } from '../../core/types';
import { fmt, polygonPath, starPoints } from '../geometry';
import { css } from './look';

const f = fmt;
export type HatchPhase = 'idle' | 'shake' | 'crack' | 'burst';

export function GenesisEgg({ genome, phase, glow, title, ref }: { genome: Genome; phase: HatchPhase; glow: string; title: string; ref?: Ref<SVGSVGElement> }): ReactElement {
  const raw = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const id = (n: string) => `egg${genome.seed.toString(36)}${raw}-${n}`;
  const t = expressGenesis(genome);
  const pal = PALETTES_V2[t.paletteIndex] ?? (PALETTES_V2[0] as (typeof PALETTES_V2)[number]);
  // Only a muted hint of the palette: the shell never reveals the family outright.
  const shell = { h: pal.primary[0], s: Math.min(40, pal.primary[1] * 0.6), l: 74 };
  const spot = { h: pal.secondary[0], s: Math.min(55, pal.secondary[1]), l: 58 };
  const rng = createRng2(genome.seed ^ 0x51ed27);
  const cx = 100;
  const cy = 108;
  const r = 52;
  const pts = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2;
    const s = Math.sin(a);
    return { x: cx + Math.cos(a) * r * (0.8 - 0.12 * Math.max(0, -s)), y: cy + s * r * (s < 0 ? 1.15 : 0.95) };
  });
  const d = `M${pts.map((p) => `${f(p.x)} ${f(p.y)}`).join('L')}Z`;
  const speckles = Array.from({ length: 9 }, () => ({ x: cx + (rng.float() - 0.5) * r * 1.2, y: cy + (rng.float() - 0.5) * r * 1.6, r: 2 + rng.float() * 5 }));
  const crack = `M${cx - 34} ${cy - 14}l9 8l7 -10l8 11l7 -9l9 10l8 -8l8 7`;
  const pieces = Array.from({ length: 7 }, (_, i) => {
    const a = -Math.PI / 2 + (i - 3) * 0.45;
    const x = cx + Math.cos(a) * r * 0.55;
    const y = cy - 22 + Math.sin(a) * 18;
    return { x, y, a, i };
  });
  return (
    <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox="-10 -10 220 220" className={`ll-creature ll-animated g2-egg g2-egg-${phase}`} role="img" aria-label={title}>
      <title>{title}</title>
      <defs>
        <radialGradient id={id('shell')} cx="35%" cy="28%" r="80%">
          <stop offset="0%" stopColor="#fffdf8" />
          <stop offset="55%" stopColor={css(shell)} />
          <stop offset="100%" stopColor={css({ ...shell, l: 48 })} />
        </radialGradient>
        <radialGradient id={id('glow')}>
          <stop offset="0%" stopColor={glow} stopOpacity="0.85" />
          <stop offset="100%" stopColor={glow} stopOpacity="0" />
        </radialGradient>
        <clipPath id={id('clip')}>
          <path d={d} />
        </clipPath>
      </defs>
      <circle className="g2-egg-glow" cx={cx} cy={cy} r="88" fill={`url(#${id('glow')})`} />
      <ellipse className="ll-shadow" cx={cx} cy={cy + r * 0.98} rx={r * 0.6} ry="5" fill="#000" opacity="0.35" />
      <g className="g2-egg-body">
        <path d={d} fill={`url(#${id('shell')})`} stroke={css({ ...shell, l: 40 }, 0.6)} strokeWidth="1.5" />
        <g clipPath={`url(#${id('clip')})`}>
          {speckles.map((s, i) => (
            <ellipse key={i} cx={f(s.x)} cy={f(s.y)} rx={f(s.r)} ry={f(s.r * 0.8)} fill={css(spot)} opacity="0.55" />
          ))}
          <ellipse cx={cx - r * 0.3} cy={cy - r * 0.5} rx={r * 0.18} ry={r * 0.32} fill="#fff" opacity="0.4" transform={`rotate(20 ${cx - r * 0.3} ${cy - r * 0.5})`} />
        </g>
        <path className="g2-egg-crack" d={crack} stroke={glow} strokeWidth="2.6" fill="none" strokeLinejoin="round" />
        <path className="g2-egg-crack g2-egg-crack2" d={`M${cx - 10} ${cy - 4}l-6 14l8 6l-4 12`} stroke={glow} strokeWidth="2" fill="none" strokeLinejoin="round" />
      </g>
      <g className="g2-egg-pieces" aria-hidden="true">
        {pieces.map((p) => (
          <path
            key={p.i}
            className="g2-egg-piece"
            style={{ ['--dx' as string]: `${f(Math.cos(p.a) * 70)}px`, ['--dy' as string]: `${f(Math.sin(p.a) * 60 - 20)}px`, ['--rot' as string]: `${(p.i - 3) * 40}deg` }}
            d={polygonPath([{ x: p.x - 7, y: p.y + 5 }, { x: p.x - 2, y: p.y - 7 }, { x: p.x + 7, y: p.y - 3 }, { x: p.x + 5, y: p.y + 6 }])}
            fill={css(shell)}
            stroke={css({ ...shell, l: 40 }, 0.6)}
          />
        ))}
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2;
          return <path key={`s${i}`} className="g2-egg-spark" style={{ ['--dx' as string]: `${f(Math.cos(a) * 90)}px`, ['--dy' as string]: `${f(Math.sin(a) * 90)}px` }} d={polygonPath(starPoints(cx, cy, 5, 1.6, 4))} fill={glow} />;
        })}
      </g>
      <path d={polygonPath(starPoints(cx, cy - 18, 6, 2.2, 4))} fill={glow} className="g2-twinkle" />
    </svg>
  );
}
