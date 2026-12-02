/**
 * Procedural creature renderer. Draws a Phenotype as layered SVG.
 * Colours are SVG attributes (not CSS) so the exported SVG/PNG matches the
 * live view. CSS classes only add motion (see styles/creature.css).
 */
import { useId, type CSSProperties, type ReactElement, type Ref } from 'react';
import type { Mood } from '../core/simulation';
import { fmt, heartPath, polygonPath, starPoints } from './geometry';
import { outlinePoint, type Phenotype } from './phenotype';

export type Reaction = 'eat' | 'play' | 'train' | 'pet' | 'sleep' | 'refuse' | 'mutate' | 'evolve';

export interface CreatureSvgProps {
  phenotype: Phenotype;
  mood: Mood;
  reaction?: Reaction | null;
  /** Incremented to restart the reaction animation. */
  reactionKey?: number;
  animated?: boolean;
  hatching?: boolean;
  title: string;
  className?: string;
  ref?: Ref<SVGSVGElement>;
}

interface Ctx {
  ph: Phenotype;
  id: (name: string) => string;
  url: (name: string) => string;
}

/* ------------------------------------------------------------------ */
/* Ears, horns, wings, tails                                          */
/* ------------------------------------------------------------------ */

function Ear({ c, angle, flip }: { c: Ctx; angle: number; flip: boolean }): ReactElement | null {
  const { ph } = c;
  const type = ph.ears.type;
  if (type === 'none') return null;
  const base = outlinePoint(ph, angle);
  const h = ph.r * 0.58 * ph.ears.scale;
  const w = ph.r * 0.5 * ph.ears.scale;
  const rot = angle + 90 + (flip ? -8 : 8);
  const p = ph.palette;
  let shape: ReactElement;
  switch (type) {
    case 'cat':
      shape = (
        <>
          <path d={`M${fmt(-w / 2)} 6Q${fmt(-w * 0.18)} ${fmt(-h * 0.6)} 0 ${fmt(-h)}Q${fmt(w * 0.18)} ${fmt(-h * 0.6)} ${fmt(w / 2)} 6Z`} fill={p.body} stroke={p.outline} strokeWidth="1.2" />
          <path d={`M${fmt(-w / 4)} 2Q${fmt(-w * 0.08)} ${fmt(-h * 0.45)} 0 ${fmt(-h * 0.72)}Q${fmt(w * 0.08)} ${fmt(-h * 0.45)} ${fmt(w / 4)} 2Z`} fill={p.cheek} />
        </>
      );
      break;
    case 'round':
      shape = (
        <>
          <circle cx="0" cy={fmt(-h * 0.42)} r={fmt(h * 0.42)} fill={p.body} stroke={p.outline} strokeWidth="1.2" />
          <circle cx="0" cy={fmt(-h * 0.42)} r={fmt(h * 0.24)} fill={p.secondaryLight} opacity="0.8" />
        </>
      );
      break;
    case 'long':
      shape = (
        <>
          <ellipse cx="0" cy={fmt(-h * 0.8)} rx={fmt(w * 0.3)} ry={fmt(h * 0.9)} fill={p.body} stroke={p.outline} strokeWidth="1.2" />
          <ellipse cx="0" cy={fmt(-h * 0.8)} rx={fmt(w * 0.14)} ry={fmt(h * 0.66)} fill={p.cheek} />
        </>
      );
      break;
    case 'fin':
      shape = (
        <>
          <path d={`M${fmt(-w / 2)} 4Q${fmt(-w * 0.55)} ${fmt(-h * 0.7)} ${fmt(w * 0.12)} ${fmt(-h)}Q${fmt(w * 0.2)} ${fmt(-h * 0.45)} ${fmt(w / 2)} 4Z`} fill={p.secondary} stroke={p.outline} strokeWidth="1" />
          {[0.25, 0.5, 0.75].map((t) => (
            <path key={t} d={`M${fmt(-w / 2 + w * t)} 2L${fmt(-w * 0.3 + w * t * 0.5)} ${fmt(-h * (0.4 + t * 0.4))}`} stroke={p.secondaryLight} strokeWidth="1" opacity="0.8" />
          ))}
        </>
      );
      break;
    case 'leaf':
      shape = (
        <>
          <path d={`M0 4Q${fmt(-w * 0.75)} ${fmt(-h * 0.5)} 0 ${fmt(-h * 1.1)}Q${fmt(w * 0.75)} ${fmt(-h * 0.5)} 0 4Z`} fill={p.body} stroke={p.outline} strokeWidth="1.2" />
          <path d={`M0 2L0 ${fmt(-h * 0.95)}`} stroke={p.secondary} strokeWidth="1.2" opacity="0.8" />
        </>
      );
      break;
    case 'feather':
      shape = (
        <>
          {[-22, 0, 22].map((a) => (
            <ellipse key={a} cx="0" cy={fmt(-h * 0.55)} rx={fmt(w * 0.16)} ry={fmt(h * 0.6)} transform={`rotate(${a} 0 0)`} fill={a === 0 ? p.secondary : p.secondaryLight} stroke={p.outline} strokeWidth="0.8" />
          ))}
        </>
      );
      break;
  }
  return (
    <g transform={`translate(${fmt(base.x)} ${fmt(base.y)}) rotate(${fmt(rot)})${flip ? ' scale(-1 1)' : ''}`} className="ll-ear">
      {shape}
    </g>
  );
}

function Horn({ c, angle, flip, scale }: { c: Ctx; angle: number; flip: boolean; scale: number }): ReactElement | null {
  const { ph } = c;
  const type = ph.horns.type;
  if (type === 'none') return null;
  const base = outlinePoint(ph, angle);
  const s = ph.horns.scale * scale;
  const h = ph.r * 0.5 * s;
  const w = ph.r * 0.22 * s;
  const p = ph.palette;
  const bone = p.secondaryLight;
  let shape: ReactElement;
  switch (type) {
    case 'nub':
      shape = <path d={`M${fmt(-w / 2)} 4Q${fmt(-w / 2)} ${fmt(-h * 0.5)} 0 ${fmt(-h * 0.55)}Q${fmt(w / 2)} ${fmt(-h * 0.5)} ${fmt(w / 2)} 4Z`} fill={bone} stroke={p.outline} strokeWidth="1" />;
      break;
    case 'curved':
      shape = <path d={`M${fmt(-w / 2)} 4Q${fmt(-w * 0.7)} ${fmt(-h * 0.8)} ${fmt(w * 0.9)} ${fmt(-h)}Q${fmt(0)} ${fmt(-h * 0.55)} ${fmt(w / 2)} 4Z`} fill={bone} stroke={p.outline} strokeWidth="1" />;
      break;
    case 'antler':
      shape = (
        <g stroke={bone} strokeWidth={fmt(Math.max(2, w * 0.4))} strokeLinecap="round" fill="none">
          <path d={`M0 4L0 ${fmt(-h)}`} />
          <path d={`M0 ${fmt(-h * 0.45)}L${fmt(w * 1.1)} ${fmt(-h * 0.8)}`} />
          <path d={`M0 ${fmt(-h * 0.7)}L${fmt(-w * 0.9)} ${fmt(-h * 1.0)}`} />
        </g>
      );
      break;
    case 'unicorn':
      shape = (
        <>
          <path d={`M${fmt(-w * 0.55)} 4L0 ${fmt(-h * 1.35)}L${fmt(w * 0.55)} 4Z`} fill={bone} stroke={p.outline} strokeWidth="1" />
          {[0.25, 0.5, 0.75].map((t) => (
            <path key={t} d={`M${fmt(-w * 0.55 * (1 - t))} ${fmt(-h * 1.35 * t + 2)}L${fmt(w * 0.55 * (1 - t))} ${fmt(-h * 1.35 * t - 3)}`} stroke={p.accent} strokeWidth="1" opacity="0.7" />
          ))}
        </>
      );
      break;
    case 'crystal':
      shape = (
        <>
          <path d={polygonPath([{ x: -w * 0.5, y: 4 }, { x: -w * 0.6, y: -h * 0.6 }, { x: 0, y: -h * 1.15 }, { x: w * 0.6, y: -h * 0.6 }, { x: w * 0.5, y: 4 }])} fill={p.accent} opacity="0.85" stroke={p.secondaryLight} strokeWidth="1" />
          <path d={polygonPath([{ x: -w * 0.1, y: 2 }, { x: -w * 0.2, y: -h * 0.6 }, { x: 0, y: -h * 1.05 }])} fill="#fff" opacity="0.45" />
        </>
      );
      break;
  }
  const tilt = angle + 90;
  return (
    <g transform={`translate(${fmt(base.x)} ${fmt(base.y + 3)}) rotate(${fmt(tilt * 0.7)})${flip ? ' scale(-1 1)' : ''}`}>{shape}</g>
  );
}

function Wing({ c, flip }: { c: Ctx; flip: boolean }): ReactElement | null {
  const { ph } = c;
  const type = ph.wings.type;
  if (type === 'none') return null;
  const W = ph.r * 0.95 * ph.wings.scale;
  const rootX = ph.cx - ph.rx * 0.72;
  const rootY = ph.cy - ph.ry * 0.18;
  const p = ph.palette;
  let shape: ReactElement;
  switch (type) {
    case 'feathered':
      shape = (
        <>
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d={`M0 0Q${fmt(-W * 0.5)} ${fmt(-W * (0.75 - i * 0.18))} ${fmt(-W * (1 - i * 0.12))} ${fmt(-W * (0.35 - i * 0.28))}Q${fmt(-W * (0.6 - i * 0.1))} ${fmt(W * (0.05 + i * 0.08))} 0 ${fmt(W * 0.18)}Z`}
              fill={i === 1 ? p.secondaryLight : p.secondary}
              stroke={p.outline}
              strokeWidth="0.8"
              opacity={1 - i * 0.12}
            />
          ))}
        </>
      );
      break;
    case 'bat':
      shape = (
        <>
          <path d={`M0 0L${fmt(-W * 0.55)} ${fmt(-W * 0.7)}L${fmt(-W * 1.05)} ${fmt(-W * 0.35)}Q${fmt(-W * 0.85)} ${fmt(-W * 0.15)} ${fmt(-W * 0.78)} ${fmt(W * 0.05)}Q${fmt(-W * 0.55)} ${fmt(-W * 0.05)} ${fmt(-W * 0.45)} ${fmt(W * 0.18)}Q${fmt(-W * 0.25)} ${fmt(W * 0.05)} 0 ${fmt(W * 0.22)}Z`} fill={p.secondary} stroke={p.outline} strokeWidth="1" />
          <path d={`M0 0L${fmt(-W * 0.78)} ${fmt(W * 0.05)}M${fmt(-W * 0.55)} ${fmt(-W * 0.7)}L${fmt(-W * 0.45)} ${fmt(W * 0.18)}`} stroke={p.outline} strokeWidth="1" opacity="0.6" />
        </>
      );
      break;
    case 'fairy':
      shape = (
        <>
          <ellipse cx={fmt(-W * 0.55)} cy={fmt(-W * 0.35)} rx={fmt(W * 0.55)} ry={fmt(W * 0.32)} transform={`rotate(-25 ${fmt(-W * 0.55)} ${fmt(-W * 0.35)})`} fill={c.url('wing')} stroke={p.secondaryLight} strokeWidth="1" />
          <ellipse cx={fmt(-W * 0.4)} cy={fmt(W * 0.12)} rx={fmt(W * 0.36)} ry={fmt(W * 0.2)} transform={`rotate(20 ${fmt(-W * 0.4)} ${fmt(W * 0.12)})`} fill={c.url('wing')} stroke={p.secondaryLight} strokeWidth="1" />
        </>
      );
      break;
    case 'fin':
      shape = (
        <>
          <path d={`M0 0Q${fmt(-W * 0.4)} ${fmt(-W * 0.85)} ${fmt(-W * 0.95)} ${fmt(-W * 0.5)}Q${fmt(-W * 0.7)} ${fmt(-W * 0.1)} 0 ${fmt(W * 0.2)}Z`} fill={p.secondary} stroke={p.outline} strokeWidth="1" opacity="0.92" />
          {[0.3, 0.55, 0.8].map((t) => (
            <path key={t} d={`M0 ${fmt(W * 0.05)}L${fmt(-W * 0.95 * t)} ${fmt(-W * 0.62 * t - W * 0.05)}`} stroke={p.secondaryLight} strokeWidth="1" />
          ))}
        </>
      );
      break;
    case 'ethereal':
      shape = (
        <>
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d={`M0 0C${fmt(-W * 0.3)} ${fmt(-W * (0.9 - i * 0.2))} ${fmt(-W * (1.1 - i * 0.15))} ${fmt(-W * (0.7 - i * 0.25))} ${fmt(-W * (1.05 - i * 0.2))} ${fmt(-W * (0.1 - i * 0.2))}C${fmt(-W * 0.7)} ${fmt(-W * 0.05)} ${fmt(-W * 0.3)} ${fmt(W * 0.1)} 0 ${fmt(W * 0.15)}Z`}
              fill={c.url('wing')}
              opacity={0.75 - i * 0.18}
            />
          ))}
        </>
      );
      break;
  }
  return (
    <g transform={flip ? `translate(${fmt(2 * ph.cx - rootX)} ${fmt(rootY)}) scale(-1 1)` : `translate(${fmt(rootX)} ${fmt(rootY)})`}>
      <g className={flip ? 'll-wing ll-wing-r' : 'll-wing'}>{shape}</g>
    </g>
  );
}

function Tail({ c, flip }: { c: Ctx; flip: boolean }): ReactElement | null {
  const { ph } = c;
  const type = ph.tail.type;
  if (type === 'none') return null;
  const L = ph.r * 0.75 * ph.tail.scale;
  const rootX = ph.cx + ph.rx * 0.72;
  const rootY = ph.cy + ph.ry * 0.5;
  const p = ph.palette;
  let shape: ReactElement;
  switch (type) {
    case 'curl':
      shape = (
        <>
          <path d={`M-4 2C${fmt(L * 0.45)} ${fmt(L * 0.12)} ${fmt(L * 0.95)} ${fmt(-L * 0.15)} ${fmt(L * 0.95)} ${fmt(-L * 0.62)}C${fmt(L * 0.95)} ${fmt(-L * 0.98)} ${fmt(L * 0.45)} ${fmt(-L * 1.0)} ${fmt(L * 0.42)} ${fmt(-L * 0.72)}C${fmt(L * 0.4)} ${fmt(-L * 0.5)} ${fmt(L * 0.68)} ${fmt(-L * 0.48)} ${fmt(L * 0.7)} ${fmt(-L * 0.66)}`} fill="none" stroke={p.body} strokeWidth={fmt(L * 0.17)} strokeLinecap="round" />
          <circle cx={fmt(L * 0.7)} cy={fmt(-L * 0.66)} r={fmt(L * 0.11)} fill={p.secondaryLight} />
        </>
      );
      break;
    case 'fluffy':
      shape = (
        <>
          <circle cx={fmt(L * 0.35)} cy={fmt(-L * 0.15)} r={fmt(L * 0.32)} fill={p.secondaryLight} stroke={p.outline} strokeWidth="1" />
          <circle cx={fmt(L * 0.62)} cy={fmt(-L * 0.42)} r={fmt(L * 0.28)} fill={p.secondaryLight} stroke={p.outline} strokeWidth="1" />
          <circle cx={fmt(L * 0.45)} cy={fmt(-L * 0.38)} r={fmt(L * 0.22)} fill={p.bodyLight} />
        </>
      );
      break;
    case 'flame':
      shape = (
        <>
          <path d={`M-4 4C${fmt(L * 0.5)} ${fmt(L * 0.1)} ${fmt(L * 0.6)} ${fmt(-L * 0.4)} ${fmt(L * 0.95)} ${fmt(-L * 1.0)}C${fmt(L * 0.95)} ${fmt(-L * 0.45)} ${fmt(L * 0.75)} ${fmt(-L * 0.1)} ${fmt(L * 0.45)} ${fmt(L * 0.15)}Z`} fill={c.url('flame')} />
          <path d={`M0 2C${fmt(L * 0.4)} 0 ${fmt(L * 0.5)} ${fmt(-L * 0.3)} ${fmt(L * 0.7)} ${fmt(-L * 0.6)}C${fmt(L * 0.68)} ${fmt(-L * 0.25)} ${fmt(L * 0.5)} ${fmt(-L * 0.02)} ${fmt(L * 0.3)} ${fmt(L * 0.1)}Z`} fill="#fff6d6" opacity="0.6" />
        </>
      );
      break;
    case 'fish':
      shape = (
        <>
          <path d={`M-4 0Q${fmt(L * 0.35)} ${fmt(-L * 0.05)} ${fmt(L * 0.5)} ${fmt(-L * 0.2)}`} stroke={p.body} strokeWidth={fmt(L * 0.2)} fill="none" strokeLinecap="round" />
          <path d={`M${fmt(L * 0.45)} ${fmt(-L * 0.2)}L${fmt(L * 0.95)} ${fmt(-L * 0.75)}Q${fmt(L * 0.75)} ${fmt(-L * 0.2)} ${fmt(L * 1.0)} ${fmt(L * 0.25)}Z`} fill={p.secondary} stroke={p.outline} strokeWidth="1" />
        </>
      );
      break;
    case 'wisp':
      shape = <path d={`M-4 -4C${fmt(L * 0.5)} ${fmt(-L * 0.05)} ${fmt(L * 0.4)} ${fmt(-L * 0.7)} ${fmt(L * 1.05)} ${fmt(-L * 0.8)}C${fmt(L * 0.6)} ${fmt(-L * 0.45)} ${fmt(L * 0.75)} ${fmt(L * 0.1)} 0 ${fmt(L * 0.12)}Z`} fill={c.url('wing')} opacity="0.9" />;
      break;
  }
  return (
    <g transform={flip ? `translate(${fmt(2 * ph.cx - rootX)} ${fmt(rootY)}) scale(-1 1)` : `translate(${fmt(rootX)} ${fmt(rootY)})`}>
      <g className="ll-tail">{shape}</g>
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Body decoration                                                    */
/* ------------------------------------------------------------------ */

function Pattern({ c }: { c: Ctx }): ReactElement | null {
  const { ph } = c;
  const p = ph.palette;
  const { cx, cy, rx, ry, r } = ph;
  const o = ph.pattern.opacity;
  switch (ph.pattern.type) {
    case 'none':
      return null;
    case 'spots':
      return (
        <g opacity={o}>
          {ph.pattern.dots.map((d, i) => (
            <circle key={i} cx={fmt(d.x)} cy={fmt(d.y)} r={fmt(d.r)} fill={p.secondary} />
          ))}
        </g>
      );
    case 'stars':
      return (
        <g opacity={o}>
          {ph.pattern.dots.map((d, i) => (
            <path key={i} d={polygonPath(starPoints(d.x, d.y, d.r * 1.3, d.r * 0.55, 4))} fill={p.secondaryLight} className="ll-twinkle" style={{ animationDelay: `${d.delay}s` }} />
          ))}
        </g>
      );
    case 'stripes':
      return (
        <g opacity={o} fill="none" stroke={p.secondary} strokeWidth={fmt(r * 0.1)} strokeLinecap="round">
          {[-0.45, 0, 0.45].map((t) => (
            <path key={t} d={`M${fmt(cx + t * rx - r * 0.12)} ${fmt(cy - ry * 1.05)}Q${fmt(cx + t * rx * 1.25)} ${fmt(cy - ry * 0.7)} ${fmt(cx + t * rx * 1.1)} ${fmt(cy - ry * 0.4)}`} />
          ))}
        </g>
      );
    case 'belly':
      return <ellipse cx={fmt(cx)} cy={fmt(cy + ry * 0.42)} rx={fmt(rx * 0.62)} ry={fmt(ry * 0.5)} fill={p.belly} opacity={o} />;
    case 'bands':
      return (
        <g opacity={o * 0.85} fill="none" stroke={p.secondary} strokeWidth={fmt(r * 0.09)}>
          {[0.18, 0.5].map((t) => (
            <path key={t} d={`M${fmt(cx - rx * 1.1)} ${fmt(cy + ry * t)}Q${fmt(cx - rx * 0.5)} ${fmt(cy + ry * (t - 0.12))} ${fmt(cx)} ${fmt(cy + ry * t)}T${fmt(cx + rx * 1.1)} ${fmt(cy + ry * t)}`} />
          ))}
        </g>
      );
    case 'rings':
      return (
        <g opacity={o} fill="none" stroke={p.accent} strokeWidth="1.6">
          {[-1, 1].map((side) => (
            <g key={side}>
              <circle cx={fmt(cx + side * rx * 0.68)} cy={fmt(cy + ry * 0.22)} r={fmt(r * 0.16)} />
              <circle cx={fmt(cx + side * rx * 0.68)} cy={fmt(cy + ry * 0.22)} r={fmt(r * 0.07)} fill={p.accent} />
            </g>
          ))}
        </g>
      );
  }
}

function FamilyMark({ c }: { c: Ctx }): ReactElement | null {
  const { ph } = c;
  const p = ph.palette;
  const top = outlinePoint(ph, -90);
  const fx = ph.cx;
  const fy = ph.eyes.y - ph.r * 0.36;
  const s = ph.r * 0.13;
  if (ph.stage === 1 && ph.mark !== 'sprout' && ph.mark !== 'flame') return null;
  switch (ph.mark) {
    case 'crescent':
      return (
        <path
          d={`M${fmt(fx + s * 0.4)} ${fmt(fy - s)}A${fmt(s)} ${fmt(s)} 0 1 0 ${fmt(fx + s * 0.4)} ${fmt(fy + s)}A${fmt(s * 0.75)} ${fmt(s * 0.75)} 0 1 1 ${fmt(fx + s * 0.4)} ${fmt(fy - s)}Z`}
          fill={p.secondaryLight}
          opacity="0.9"
        />
      );
    case 'sprout':
      return (
        <g transform={`translate(${fmt(top.x)} ${fmt(top.y + 2)})`}>
          <path d={`M0 0Q1 -6 0 ${fmt(-s * 1.6)}`} stroke={p.bodyShade} strokeWidth="1.6" fill="none" />
          <path d={`M0 ${fmt(-s * 1.4)}Q${fmt(-s * 1.6)} ${fmt(-s * 2.4)} ${fmt(-s * 1.9)} ${fmt(-s * 1.1)}Q${fmt(-s * 0.8)} ${fmt(-s * 0.9)} 0 ${fmt(-s * 1.4)}Z`} fill={p.bodyLight} stroke={p.outline} strokeWidth="0.8" />
          <path d={`M0 ${fmt(-s * 1.5)}Q${fmt(s * 1.5)} ${fmt(-s * 2.6)} ${fmt(s * 1.9)} ${fmt(-s * 1.3)}Q${fmt(s * 0.8)} ${fmt(-s * 1)} 0 ${fmt(-s * 1.5)}Z`} fill={p.bodyLight} stroke={p.outline} strokeWidth="0.8" />
        </g>
      );
    case 'flame':
      return (
        <g transform={`translate(${fmt(top.x)} ${fmt(top.y + 4)})`} className="ll-flicker">
          <path d={`M${fmt(-s * 1.2)} 0C${fmt(-s * 1.5)} ${fmt(-s * 1.6)} ${fmt(-s * 0.2)} ${fmt(-s * 1.8)} 0 ${fmt(-s * 3.2)}C${fmt(s * 0.6)} ${fmt(-s * 2)} ${fmt(s * 1.6)} ${fmt(-s * 1.6)} ${fmt(s * 1.2)} 0Z`} fill={c.url('flame')} />
          <path d={`M${fmt(-s * 0.5)} 0C${fmt(-s * 0.6)} ${fmt(-s * 0.9)} 0 ${fmt(-s * 1.2)} ${fmt(s * 0.1)} ${fmt(-s * 1.9)}C${fmt(s * 0.4)} ${fmt(-s * 1.1)} ${fmt(s * 0.8)} ${fmt(-s * 0.8)} ${fmt(s * 0.5)} 0Z`} fill="#fff6d6" opacity="0.7" />
        </g>
      );
    case 'wave':
      return (
        <path d={`M${fmt(fx - s * 1.6)} ${fmt(fy)}q${fmt(s * 0.4)} ${fmt(-s * 0.8)} ${fmt(s * 0.8)} 0t${fmt(s * 0.8)} 0t${fmt(s * 0.8)} 0t${fmt(s * 0.8)} 0`} stroke={p.secondaryLight} strokeWidth="1.8" fill="none" strokeLinecap="round" opacity="0.9" />
      );
    case 'gem':
      return (
        <g>
          <path d={polygonPath([{ x: fx, y: fy - s * 1.1 }, { x: fx + s * 0.8, y: fy }, { x: fx, y: fy + s * 1.1 }, { x: fx - s * 0.8, y: fy }])} fill={p.accent} stroke={p.secondaryLight} strokeWidth="0.8" />
          <path d={polygonPath([{ x: fx, y: fy - s * 1.1 }, { x: fx - s * 0.8, y: fy }, { x: fx, y: fy }])} fill="#fff" opacity="0.5" />
        </g>
      );
    case 'veil':
      return <path d={polygonPath(starPoints(fx, fy, s * 1.1, s * 0.3, 4))} fill={p.accent} className="ll-twinkle" />;
    default:
      // Genesis families are drawn by renderer v2 only.
      return null;
  }
}

function Crystals({ c }: { c: Ctx }): ReactElement | null {
  const { ph } = c;
  if (ph.features.crystals === 0) return null;
  const angles = [-150, -30, -125].slice(0, ph.features.crystals);
  const p = ph.palette;
  return (
    <g>
      {angles.map((a, i) => {
        const pt = outlinePoint(ph, a);
        const h = ph.r * (0.42 - i * 0.08);
        const w = h * 0.4;
        return (
          <g key={a} transform={`translate(${fmt(pt.x)} ${fmt(pt.y + 2)}) rotate(${fmt(a + 90)})`}>
            <path d={polygonPath([{ x: -w / 2, y: 3 }, { x: -w / 2, y: -h * 0.6 }, { x: 0, y: -h }, { x: w / 2, y: -h * 0.6 }, { x: w / 2, y: 3 }])} fill={p.accent} opacity="0.85" stroke={p.secondaryLight} strokeWidth="0.8" />
            <path d={polygonPath([{ x: -w / 2, y: 3 }, { x: -w / 2, y: -h * 0.6 }, { x: 0, y: -h }, { x: 0, y: 3 }])} fill="#fff" opacity="0.35" />
          </g>
        );
      })}
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Face                                                               */
/* ------------------------------------------------------------------ */

type EyeState = 'open' | 'closed' | 'happy' | 'tired';

function Eye({ c, x, mirror, state }: { c: Ctx; x: number; mirror: boolean; state: EyeState }): ReactElement {
  const { ph } = c;
  const p = ph.palette;
  const y = ph.eyes.y;
  const shape = ph.eyes.shape;
  const s = ph.eyes.size * (shape === 'sparkle' ? 1.12 : shape === 'button' ? 0.62 : 1);
  if (state === 'closed') {
    return <path d={`M${fmt(x - s)} ${fmt(y)}Q${fmt(x)} ${fmt(y + s * 0.75)} ${fmt(x + s)} ${fmt(y)}`} stroke={p.pupil} strokeWidth="2.2" fill="none" strokeLinecap="round" />;
  }
  if (state === 'happy') {
    return <path d={`M${fmt(x - s)} ${fmt(y + s * 0.3)}Q${fmt(x)} ${fmt(y - s * 0.8)} ${fmt(x + s)} ${fmt(y + s * 0.3)}`} stroke={p.pupil} strokeWidth="2.4" fill="none" strokeLinecap="round" />;
  }
  const ry = shape === 'oval' ? s * 1.25 : shape === 'slit' ? s * 0.95 : s;
  const highlight = ph.eyes.starlit ? (
    <path d={polygonPath(starPoints(x - s * 0.32, y - ry * 0.35, s * 0.42, s * 0.13, 4))} fill="#fff" />
  ) : (
    <circle cx={fmt(x - s * 0.32 * (mirror ? -1 : 1))} cy={fmt(y - ry * 0.38)} r={fmt(s * 0.3)} fill="#fff" />
  );
  let eye: ReactElement;
  if (shape === 'button') {
    eye = (
      <>
        <circle cx={fmt(x)} cy={fmt(y)} r={fmt(s)} fill={p.pupil} />
        <circle cx={fmt(x - s * 0.3)} cy={fmt(y - s * 0.35)} r={fmt(s * 0.32)} fill="#fff" />
      </>
    );
  } else if (shape === 'slit') {
    eye = (
      <>
        <path d={`M${fmt(x - s * 1.1)} ${fmt(y)}Q${fmt(x)} ${fmt(y - ry * 1.3)} ${fmt(x + s * 1.1)} ${fmt(y)}Q${fmt(x)} ${fmt(y + ry * 1.3)} ${fmt(x - s * 1.1)} ${fmt(y)}Z`} fill={c.url('iris')} stroke={p.pupil} strokeWidth="1.2" />
        <ellipse cx={fmt(x)} cy={fmt(y)} rx={fmt(s * 0.18)} ry={fmt(ry * 0.75)} fill={p.pupil} />
        <circle cx={fmt(x - s * 0.45)} cy={fmt(y - ry * 0.3)} r={fmt(s * 0.18)} fill="#fff" />
      </>
    );
  } else {
    eye = (
      <>
        <ellipse cx={fmt(x)} cy={fmt(y)} rx={fmt(s)} ry={fmt(ry)} fill={p.pupil} />
        <ellipse cx={fmt(x)} cy={fmt(y + ry * 0.12)} rx={fmt(s * 0.74)} ry={fmt(ry * 0.74)} fill={c.url('iris')} />
        <ellipse cx={fmt(x)} cy={fmt(y + ry * 0.12)} rx={fmt(s * 0.36)} ry={fmt(ry * 0.38)} fill={p.pupil} />
        {highlight}
        <circle cx={fmt(x + s * 0.34 * (mirror ? -1 : 1))} cy={fmt(y + ry * 0.38)} r={fmt(s * 0.13)} fill="#fff" opacity="0.85" />
      </>
    );
  }
  const lid =
    state === 'tired' || shape === 'sleepy' ? (
      <path d={`M${fmt(x - s * 1.15)} ${fmt(y - ry * 1.2)}L${fmt(x + s * 1.15)} ${fmt(y - ry * 1.2)}L${fmt(x + s * 1.15)} ${fmt(y - ry * (state === 'tired' ? 0 : 0.25))}Q${fmt(x)} ${fmt(y + ry * (state === 'tired' ? 0.25 : 0))} ${fmt(x - s * 1.15)} ${fmt(y - ry * (state === 'tired' ? 0 : 0.25))}Z`} fill={p.body} />
    ) : null;
  return (
    <g>
      {ph.eyes.glowing && <circle cx={fmt(x)} cy={fmt(y)} r={fmt(s * 1.7)} fill={c.url('eyeGlow')} />}
      {eye}
      {lid}
    </g>
  );
}

function Mouth({ c, mood, eating }: { c: Ctx; mood: Mood; eating: boolean }): ReactElement {
  const { ph } = c;
  const p = ph.palette;
  const x = ph.cx;
  const y = ph.eyes.y + ph.r * 0.3;
  const w = ph.r * 0.14;
  const stroke = { stroke: p.pupil, strokeWidth: 2, fill: 'none', strokeLinecap: 'round' as const };
  if (eating) {
    return <ellipse className="ll-chomp" cx={fmt(x)} cy={fmt(y + 2)} rx={fmt(w * 0.7)} ry={fmt(w * 0.6)} fill={p.pupil} />;
  }
  switch (mood) {
    case 'happy':
      return (
        <g>
          <path d={`M${fmt(x - w)} ${fmt(y - 1)}Q${fmt(x)} ${fmt(y + w * 1.4)} ${fmt(x + w)} ${fmt(y - 1)}Z`} fill={p.pupil} />
          <path d={`M${fmt(x - w * 0.5)} ${fmt(y + w * 0.45)}Q${fmt(x)} ${fmt(y + w * 0.05)} ${fmt(x + w * 0.5)} ${fmt(y + w * 0.45)}Q${fmt(x)} ${fmt(y + w * 0.95)} ${fmt(x - w * 0.5)} ${fmt(y + w * 0.45)}Z`} fill="#ff8fa8" />
        </g>
      );
    case 'sad':
    case 'unwell':
      return <path d={`M${fmt(x - w)} ${fmt(y + w * 0.5)}Q${fmt(x)} ${fmt(y - w * 0.4)} ${fmt(x + w)} ${fmt(y + w * 0.5)}`} {...stroke} />;
    case 'hungry':
      return <ellipse cx={fmt(x)} cy={fmt(y + 1)} rx={fmt(w * 0.45)} ry={fmt(w * 0.55)} fill={p.pupil} />;
    case 'tired':
      return <path d={`M${fmt(x - w * 0.8)} ${fmt(y + 1)}q${fmt(w * 0.4)} -2 ${fmt(w * 0.8)} 0t${fmt(w * 0.8)} 0`} {...stroke} />;
    case 'sleeping':
      return <ellipse cx={fmt(x)} cy={fmt(y + 1)} rx={fmt(w * 0.28)} ry={fmt(w * 0.32)} fill={p.pupil} opacity="0.8" />;
    default:
      return <path d={`M${fmt(x - w)} ${fmt(y)}Q${fmt(x - w * 0.5)} ${fmt(y + w * 0.7)} ${fmt(x)} ${fmt(y)}Q${fmt(x + w * 0.5)} ${fmt(y + w * 0.7)} ${fmt(x + w)} ${fmt(y)}`} {...stroke} />;
  }
}

function Face({ c, mood, reaction }: { c: Ctx; mood: Mood; reaction: Reaction | null }): ReactElement {
  const { ph } = c;
  const p = ph.palette;
  const sp = ph.eyes.spacing;
  const state: EyeState =
    mood === 'sleeping' ? 'closed' : reaction === 'pet' || reaction === 'play' ? 'happy' : mood === 'tired' || mood === 'unwell' ? 'tired' : 'open';
  const cheekY = ph.eyes.y + ph.eyes.size * 1.35;
  const cheekX = sp * 1.32;
  const sad = mood === 'sad' || mood === 'unwell';
  return (
    <g>
      <g className={state === 'open' ? 'll-blink' : undefined}>
        <Eye c={c} x={ph.cx - sp} mirror={false} state={state} />
        <Eye c={c} x={ph.cx + sp} mirror state={state} />
      </g>
      {sad && (
        <g stroke={p.pupil} strokeWidth="1.8" strokeLinecap="round" opacity="0.7">
          <path d={`M${fmt(ph.cx - sp - ph.eyes.size)} ${fmt(ph.eyes.y - ph.eyes.size * 1.5)}L${fmt(ph.cx - sp + ph.eyes.size * 0.6)} ${fmt(ph.eyes.y - ph.eyes.size * 1.9)}`} />
          <path d={`M${fmt(ph.cx + sp + ph.eyes.size)} ${fmt(ph.eyes.y - ph.eyes.size * 1.5)}L${fmt(ph.cx + sp - ph.eyes.size * 0.6)} ${fmt(ph.eyes.y - ph.eyes.size * 1.9)}`} />
        </g>
      )}
      {mood === 'sad' && <path className="ll-tear" d={`M${fmt(ph.cx - sp + ph.eyes.size * 0.6)} ${fmt(ph.eyes.y + ph.eyes.size)}q-2 4 0 6q2 -2 0 -6Z`} fill="#9fd8ff" />}
      {ph.features.thirdEye && (
        <g>
          <path d={`M${fmt(ph.cx - ph.eyes.size * 0.55)} ${fmt(ph.eyes.y - ph.r * 0.34)}Q${fmt(ph.cx)} ${fmt(ph.eyes.y - ph.r * 0.34 - ph.eyes.size * 0.9)} ${fmt(ph.cx + ph.eyes.size * 0.55)} ${fmt(ph.eyes.y - ph.r * 0.34)}Q${fmt(ph.cx)} ${fmt(ph.eyes.y - ph.r * 0.34 + ph.eyes.size * 0.9)} ${fmt(ph.cx - ph.eyes.size * 0.55)} ${fmt(ph.eyes.y - ph.r * 0.34)}Z`} fill={mood === 'sleeping' ? p.bodyShade : p.accent} stroke={p.pupil} strokeWidth="1" />
          {mood !== 'sleeping' && <circle cx={fmt(ph.cx)} cy={fmt(ph.eyes.y - ph.r * 0.34)} r={fmt(ph.eyes.size * 0.2)} fill={p.pupil} />}
        </g>
      )}
      <ellipse cx={fmt(ph.cx - cheekX)} cy={fmt(cheekY)} rx={fmt(ph.eyes.size * 0.75)} ry={fmt(ph.eyes.size * 0.42)} fill={p.cheek} opacity={reaction === 'pet' || ph.features.bondHeart ? 1 : 0.7} />
      <ellipse cx={fmt(ph.cx + cheekX)} cy={fmt(cheekY)} rx={fmt(ph.eyes.size * 0.75)} ry={fmt(ph.eyes.size * 0.42)} fill={p.cheek} opacity={reaction === 'pet' || ph.features.bondHeart ? 1 : 0.7} />
      {ph.features.freckles &&
        [-1, 1].map((side) =>
          [0, 1, 2].map((i) => (
            <circle key={`${side}${i}`} cx={fmt(ph.cx + side * (cheekX + (i - 1) * ph.eyes.size * 0.45))} cy={fmt(cheekY - ph.eyes.size * 0.15 + (i % 2) * 2)} r="0.9" fill={p.secondaryLight} />
          )),
        )}
      <Mouth c={c} mood={mood} eating={reaction === 'eat'} />
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Effects                                                            */
/* ------------------------------------------------------------------ */

function Particles({ c }: { c: Ctx }): ReactElement | null {
  const { ph } = c;
  if (ph.particles.length === 0) return null;
  const p = ph.palette;
  return (
    <g className="ll-particles" aria-hidden="true">
      {ph.particles.map((d, i) => {
        const style: CSSProperties = { animationDelay: `${fmt(d.delay)}s` };
        switch (ph.particle) {
          case 'star':
          case 'shard':
            return <path key={i} className="ll-particle" style={style} d={polygonPath(starPoints(d.x, d.y, d.r * 1.8, d.r * 0.5, 4))} fill={i % 2 ? p.accent : '#fff'} />;
          case 'bubble':
            return <circle key={i} className="ll-particle" style={style} cx={fmt(d.x)} cy={fmt(d.y)} r={fmt(d.r * 1.2)} fill="none" stroke={p.secondaryLight} strokeWidth="0.8" />;
          case 'leaf':
            return <ellipse key={i} className="ll-particle" style={style} cx={fmt(d.x)} cy={fmt(d.y)} rx={fmt(d.r * 1.4)} ry={fmt(d.r * 0.7)} fill={p.bodyLight} />;
          case 'ember':
            return <circle key={i} className="ll-particle" style={style} cx={fmt(d.x)} cy={fmt(d.y)} r={fmt(d.r)} fill={p.accent} />;
          default:
            return <circle key={i} className="ll-particle" style={style} cx={fmt(d.x)} cy={fmt(d.y)} r={fmt(d.r)} fill={p.secondaryLight} />;
        }
      })}
    </g>
  );
}

function ReactionLayer({ c, reaction, mood }: { c: Ctx; reaction: Reaction | null; mood: Mood }): ReactElement | null {
  const { ph } = c;
  const p = ph.palette;
  const topY = ph.cy - ph.ry - 6;
  if (mood === 'sleeping') {
    return (
      <g className="ll-zzz" fill="none" stroke={p.secondaryLight} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {[0, 1, 2].map((i) => {
          const s = 5 + i * 2;
          const x = ph.cx + ph.rx * 0.6 + i * 9;
          const y = topY + 6 - i * 12;
          return <path key={i} style={{ animationDelay: `${i * 0.8}s` }} d={`M${fmt(x)} ${fmt(y)}h${s}l${-s} ${s}h${s}`} />;
        })}
      </g>
    );
  }
  switch (reaction) {
    case 'pet':
      return (
        <g aria-hidden="true">
          {[-1, 0, 1].map((i) => (
            <path key={i} className="ll-rise" style={{ animationDelay: `${(i + 1) * 0.15}s` }} d={heartPath(ph.cx + i * 18, topY - 2 - Math.abs(i) * -6, 5)} fill={p.cheek.replace(/\/ [\d.]+\)/, ')')} />
          ))}
        </g>
      );
    case 'play':
    case 'mutate':
      return (
        <g aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => {
            const a = (i / 5) * Math.PI * 2;
            return <path key={i} className="ll-burst" style={{ animationDelay: `${i * 0.06}s` }} d={polygonPath(starPoints(ph.cx + Math.cos(a) * ph.r * 1.3, ph.cy + Math.sin(a) * ph.r * 1.1, 5, 1.6, 4))} fill={reaction === 'mutate' ? p.accent : '#fff'} />;
          })}
        </g>
      );
    case 'train':
      return <path className="ll-rise" aria-hidden="true" d={`M${fmt(ph.cx + ph.rx * 0.8)} ${fmt(topY + 10)}q-4 6 0 8q4 -2 0 -8Z`} fill="#9fd8ff" />;
    case 'eat':
      return (
        <g aria-hidden="true">
          <circle className="ll-crumb" cx={fmt(ph.cx + 6)} cy={fmt(ph.eyes.y + ph.r * 0.42)} r="2" fill={p.secondary} />
          <circle className="ll-crumb" style={{ animationDelay: '0.2s' }} cx={fmt(ph.cx - 5)} cy={fmt(ph.eyes.y + ph.r * 0.44)} r="1.6" fill={p.secondaryLight} />
        </g>
      );
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/* Egg                                                                */
/* ------------------------------------------------------------------ */

function Egg({ c, hatching }: { c: Ctx; hatching: boolean }): ReactElement {
  const { ph } = c;
  const p = ph.palette;
  const cx = 100;
  const cy = 112;
  const r = 50;
  const pts = [];
  for (let i = 0; i < 32; i++) {
    const t = (i / 32) * Math.PI * 2;
    const s = Math.sin(t);
    pts.push({ x: cx + Math.cos(t) * r * (0.8 - 0.12 * Math.max(0, -s)), y: cy + s * r * (s < 0 ? 1.15 : 0.95) });
  }
  const d = `M${pts.map((pt) => `${fmt(pt.x)} ${fmt(pt.y)}`).join('L')}Z`;
  const showSpots = ph.pattern.type !== 'none' && ph.pattern.type !== 'belly';
  return (
    <g className={hatching ? 'll-egg ll-egg-hatching' : 'll-egg'}>
      <ellipse cx={cx} cy={cy + r * 0.98} rx={r * 0.6} ry="5" fill="#000" opacity="0.35" className="ll-shadow" />
      <clipPath id={c.id('eggClip')}>
        <path d={d} />
      </clipPath>
      <path d={d} fill={c.url('body')} stroke={p.outline} strokeWidth="1.5" />
      <g clipPath={c.url('eggClip')}>
        {showSpots &&
          ph.pattern.dots.map((dot, i) => (
            <circle key={i} cx={fmt(cx + (dot.x - ph.cx) * 1.1)} cy={fmt(cy + (dot.y - ph.cy) * 1.2)} r={fmt(dot.r * 1.2)} fill={p.secondary} opacity="0.7" />
          ))}
        <path d={`M${cx - r} ${cy + 8}q12.5 -10 25 0t25 0t25 0t25 0`} stroke={p.secondaryLight} strokeWidth="6" fill="none" opacity="0.8" />
        <ellipse cx={cx - r * 0.3} cy={cy - r * 0.5} rx={r * 0.18} ry={r * 0.3} fill="#fff" opacity="0.35" transform={`rotate(20 ${cx - r * 0.3} ${cy - r * 0.5})`} />
      </g>
      <path d={polygonPath(starPoints(cx, cy - 14, 6, 2.2, 4))} fill={p.accent} className="ll-twinkle" />
      {hatching && (
        <path className="ll-crack" d={`M${cx - 30} ${cy - 18}l8 8l7 -9l8 10l7 -8l8 9l8 -7`} stroke={p.pupil} strokeWidth="2.2" fill="none" strokeLinejoin="round" />
      )}
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Root                                                               */
/* ------------------------------------------------------------------ */

export function CreatureSvg({ phenotype: ph, mood, reaction = null, reactionKey = 0, animated = true, hatching = false, title, className, ref }: CreatureSvgProps): ReactElement {
  const rawId = useId();
  const prefix = `ll${ph.uid}${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const c: Ctx = { ph, id: (n) => `${prefix}-${n}`, url: (n) => `url(#${prefix}-${n})` };
  const p = ph.palette;
  const style = {
    '--breathe': `${fmt(ph.anim.breathe)}s`,
    '--float': `${fmt(ph.anim.float)}px`,
    '--float-dur': `${fmt(ph.anim.breathe * 1.6)}s`,
    '--blink': `${fmt(ph.anim.blink)}s`,
    '--bounce': `${fmt(ph.anim.bounce)}`,
  } as CSSProperties;
  const classes = ['ll-creature', animated ? 'll-animated' : 'll-static', `ll-mood-${mood}`, reaction ? `ll-react-${reaction}` : '', className ?? '']
    .filter(Boolean)
    .join(' ');

  const glowRadius = ph.glow === 'aura' ? ph.r * 1.85 : ph.r * 1.5;
  const isEgg = ph.stage === 0;

  return (
    <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox="-10 -10 220 220" className={classes} style={style} role="img" aria-label={title} data-renderer={ph.rendererVersion}>
      <title>{title}</title>
      <defs>
        <radialGradient id={c.id('body')} cx="38%" cy="30%" r="75%">
          <stop offset="0%" stopColor={p.bodyLight} />
          <stop offset="55%" stopColor={p.body} />
          <stop offset="100%" stopColor={p.bodyShade} />
        </radialGradient>
        <radialGradient id={c.id('glow')}>
          <stop offset="0%" stopColor={p.glow} stopOpacity="0.55" />
          <stop offset="60%" stopColor={p.glow} stopOpacity="0.18" />
          <stop offset="100%" stopColor={p.glow} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={c.id('eyeGlow')}>
          <stop offset="0%" stopColor={p.irisLight} stopOpacity="0.7" />
          <stop offset="100%" stopColor={p.irisLight} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={c.id('iris')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.iris} />
          <stop offset="100%" stopColor={p.irisLight} />
        </linearGradient>
        <linearGradient id={c.id('wing')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={p.secondaryLight} stopOpacity="0.9" />
          <stop offset="100%" stopColor={p.accent} stopOpacity="0.35" />
        </linearGradient>
        <linearGradient id={c.id('flame')} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0%" stopColor={p.accent} />
          <stop offset="100%" stopColor={p.secondaryLight} />
        </linearGradient>
        <linearGradient id={c.id('aurora')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={p.aurora[0]} />
          <stop offset="50%" stopColor={p.aurora[1]} />
          <stop offset="100%" stopColor={p.aurora[2]} />
        </linearGradient>
        <radialGradient id={c.id('heart')}>
          <stop offset="0%" stopColor="#fff" />
          <stop offset="45%" stopColor={p.accent} />
          <stop offset="100%" stopColor={p.accent} stopOpacity="0" />
        </radialGradient>
        {!isEgg && (
          <clipPath id={c.id('clip')}>
            <path d={ph.bodyPath} />
          </clipPath>
        )}
      </defs>

      {ph.glow !== 'none' && (
        <circle className={ph.glow === 'pulse' || ph.glow === 'aura' ? 'll-pulse' : undefined} cx={ph.cx} cy={isEgg ? 112 : ph.cy} r={fmt(isEgg ? 80 : glowRadius)} fill={c.url('glow')} />
      )}
      {ph.features.celestialRing && (
        <g className="ll-orbit" aria-hidden="true">
          <ellipse cx={ph.cx} cy={ph.cy} rx={fmt(ph.r * 1.7)} ry={fmt(ph.r * 0.42)} transform={`rotate(-14 ${ph.cx} ${ph.cy})`} fill="none" stroke={p.accent} strokeWidth="1.2" strokeDasharray="2 5" opacity="0.8" />
        </g>
      )}

      {isEgg ? (
        <Egg c={c} hatching={hatching} />
      ) : (
        <>
          <ellipse className="ll-shadow" cx={ph.cx} cy={fmt(ph.cy + ph.ry + 8)} rx={fmt(ph.rx * 0.78)} ry="5" fill="#000" opacity="0.35" />
          <g className="ll-float">
            <g className="ll-react" key={reactionKey}>
              {ph.features.shadowEcho && <path className="ll-echo" d={ph.bodyPath} fill={p.accent} opacity="0.22" transform="translate(7 -5)" />}
              <Wing c={c} flip={false} />
              <Wing c={c} flip />
              <Tail c={c} flip={false} />
              {ph.tail.twin && <Tail c={c} flip />}
              <g className="ll-breathe">
                <Ear c={c} angle={-128} flip={false} />
                <Ear c={c} angle={-52} flip />
                {ph.horns.type === 'unicorn' ? (
                  <Horn c={c} angle={-90} flip={false} scale={1} />
                ) : (
                  <>
                    <Horn c={c} angle={-108} flip scale={1} />
                    <Horn c={c} angle={-72} flip={false} scale={1} />
                    {ph.horns.pairs === 2 && (
                      <>
                        <Horn c={c} angle={-135} flip scale={0.7} />
                        <Horn c={c} angle={-45} flip={false} scale={0.7} />
                      </>
                    )}
                  </>
                )}
                <Crystals c={c} />
                <path d={ph.bodyPath} fill={c.url('body')} stroke={ph.glow === 'neon' ? p.accent : p.outline} strokeWidth={ph.glow === 'neon' ? 2.4 : 1.5} />
                <g clipPath={c.url('clip')}>
                  <Pattern c={c} />
                  {ph.features.aurora && <path d={ph.bodyPath} fill={c.url('aurora')} opacity="0.35" />}
                  {ph.features.prismatic && <path className="ll-prism" d={ph.bodyPath} fill={c.url('aurora')} opacity="0.3" />}
                  <ellipse cx={fmt(ph.cx - ph.rx * 0.35)} cy={fmt(ph.cy - ph.ry * 0.55)} rx={fmt(ph.rx * 0.28)} ry={fmt(ph.ry * 0.16)} fill="#fff" opacity="0.22" transform={`rotate(-25 ${fmt(ph.cx - ph.rx * 0.35)} ${fmt(ph.cy - ph.ry * 0.55)})`} />
                </g>
                <FamilyMark c={c} />
                {ph.features.cosmicHeart ? (
                  <g className="ll-pulse">
                    <circle cx={ph.cx} cy={fmt(ph.cy + ph.ry * 0.42)} r={fmt(ph.r * 0.3)} fill={c.url('heart')} />
                    <path d={heartPath(ph.cx, ph.cy + ph.ry * 0.42, ph.r * 0.1)} fill="#fff" opacity="0.9" />
                  </g>
                ) : (
                  ph.features.bondHeart && <path d={heartPath(ph.cx, ph.cy + ph.ry * 0.45, ph.r * 0.09)} fill={p.cheek} />
                )}
                <Face c={c} mood={mood} reaction={reaction} />
              </g>
              {ph.features.halo && (
                <ellipse className="ll-halo" cx={ph.cx} cy={fmt(ph.cy - ph.ry - 14)} rx={fmt(ph.r * 0.42)} ry={fmt(ph.r * 0.11)} fill="none" stroke="#ffe9a8" strokeWidth="3" opacity="0.9" />
              )}
              {ph.features.crown && (
                <g className="ll-crown">
                  {[-2, -1, 0, 1, 2].map((i) => (
                    <path key={i} d={polygonPath(starPoints(ph.cx + i * ph.r * 0.25, ph.cy - ph.ry - 12 - (2 - Math.abs(i)) * 5, 4.5, 1.5, 4))} fill="#fff4c2" />
                  ))}
                </g>
              )}
            </g>
          </g>
        </>
      )}
      {animated && <Particles c={c} />}
      {!isEgg && <ReactionLayer c={c} reaction={reaction} mood={mood} />}
    </svg>
  );
}
