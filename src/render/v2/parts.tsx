/** Renderer v2 — ears (8×3), horns (8×4), wings (8×3), tails (8×3). */
import type { ReactElement } from 'react';
import { fmt, polygonPath } from '../geometry';
import type { Ctx } from './body';

const f = fmt;

/* ------------------------------- ears ------------------------------- */

function earShape(c: Ctx, form: string, style: string, h: number, w: number): ReactElement {
  const { colors } = c.look;
  const fill = c.url('limb');
  const stroke = colors.outline;
  const tuft = style === 'tufted' ? <path d={`M0 ${f(-h * 0.92)}l${f(-w * 0.12)} ${f(-h * 0.22)}l${f(w * 0.12)} ${f(h * 0.1)}l${f(w * 0.12)} ${f(-h * 0.14)}l${f(-w * 0.02)} ${f(h * 0.26)}Z`} fill={colors.secondaryLight} /> : null;
  const notch = style === 'notched' ? <path d={`M${f(w * 0.22)} ${f(-h * 0.62)}l${f(w * 0.2)} ${f(-h * 0.05)}l${f(-w * 0.12)} ${f(h * 0.14)}Z`} fill={colors.bodyDeep} /> : null;
  switch (form) {
    case 'cat':
      return (
        <>
          <path d={`M${f(-w / 2)} 6Q${f(-w * 0.18)} ${f(-h * 0.6)} 0 ${f(-h)}Q${f(w * 0.18)} ${f(-h * 0.6)} ${f(w / 2)} 6Z`} fill={fill} stroke={stroke} strokeWidth="1.2" />
          <path d={`M${f(-w / 4)} 2Q${f(-w * 0.08)} ${f(-h * 0.45)} 0 ${f(-h * 0.72)}Q${f(w * 0.08)} ${f(-h * 0.45)} ${f(w / 4)} 2Z`} fill={colors.cheek} />
          {tuft}
          {notch}
        </>
      );
    case 'round':
      return (
        <>
          <circle cx="0" cy={f(-h * 0.42)} r={f(h * 0.42)} fill={fill} stroke={stroke} strokeWidth="1.2" />
          <circle cx="0" cy={f(-h * 0.42)} r={f(h * 0.24)} fill={colors.secondaryLight} opacity="0.85" />
          {style === 'tufted' && <path d={`M${f(-h * 0.1)} ${f(-h * 0.82)}l${f(h * 0.1)} ${f(-h * 0.22)}l${f(h * 0.1)} ${f(h * 0.22)}`} fill={colors.secondaryLight} />}
          {notch}
        </>
      );
    case 'long':
      return (
        <>
          <ellipse cx="0" cy={f(-h * 0.8)} rx={f(w * 0.3)} ry={f(h * 0.9)} fill={fill} stroke={stroke} strokeWidth="1.2" />
          <ellipse cx="0" cy={f(-h * 0.8)} rx={f(w * 0.14)} ry={f(h * 0.66)} fill={colors.cheek} />
          {style === 'tufted' && <path d={`M0 ${f(-h * 1.7)}l${f(-w * 0.1)} ${f(-h * 0.16)}M0 ${f(-h * 1.7)}l${f(w * 0.1)} ${f(-h * 0.16)}`} stroke={colors.secondaryLight} strokeWidth="2" strokeLinecap="round" />}
          {style === 'notched' && <path d={`M${f(w * 0.22)} ${f(-h * 1.1)}l${f(w * 0.12)} ${f(-h * 0.08)}l0 ${f(h * 0.18)}Z`} fill={colors.bodyDeep} />}
        </>
      );
    case 'fin':
      return (
        <>
          <path d={`M${f(-w / 2)} 4Q${f(-w * 0.55)} ${f(-h * 0.7)} ${f(w * 0.12)} ${f(-h)}Q${f(w * 0.2)} ${f(-h * 0.45)} ${f(w / 2)} 4Z`} fill={colors.secondary} stroke={stroke} strokeWidth="1" opacity="0.92" />
          {[0.25, 0.5, 0.75].map((k) => (
            <path key={k} d={`M${f(-w / 2 + w * k)} 2L${f(-w * 0.3 + w * k * 0.5)} ${f(-h * (0.4 + k * 0.4))}`} stroke={colors.secondaryLight} strokeWidth="1" opacity="0.8" />
          ))}
          {tuft}
          {notch}
        </>
      );
    case 'leaf':
      return (
        <>
          <path d={`M0 4Q${f(-w * 0.75)} ${f(-h * 0.5)} 0 ${f(-h * 1.1)}Q${f(w * 0.75)} ${f(-h * 0.5)} 0 4Z`} fill={colors.secondary} stroke={stroke} strokeWidth="1.1" />
          <path d={`M0 2L0 ${f(-h * 0.95)}M0 ${f(-h * 0.4)}l${f(w * 0.2)} ${f(-h * 0.14)}M0 ${f(-h * 0.6)}l${f(-w * 0.2)} ${f(-h * 0.14)}`} stroke={colors.secondaryShade} strokeWidth="1" />
          {tuft}
          {notch}
        </>
      );
    case 'feather':
      return (
        <>
          {[-22, 0, 22].map((a) => (
            <ellipse key={a} cx="0" cy={f(-h * 0.55)} rx={f(w * 0.16)} ry={f(h * 0.6)} transform={`rotate(${a} 0 0)`} fill={a === 0 ? colors.secondary : colors.secondaryLight} stroke={stroke} strokeWidth="0.8" />
          ))}
          {style !== 'plain' && <circle cx="0" cy={f(-h * 1.1)} r={f(w * 0.1)} fill={colors.accent} />}
        </>
      );
    case 'antenna':
      return (
        <>
          <path d={`M0 2L0 ${f(-h * 0.95)}`} stroke={style === 'plain' ? '#7d88a8' : colors.secondaryShade} strokeWidth={f(Math.max(1.6, w * 0.12))} strokeLinecap="round" />
          <circle className="g2-led" cx="0" cy={f(-h)} r={f(w * 0.2)} fill={colors.accent} />
          {style === 'tufted' && <circle cx="0" cy={f(-h)} r={f(w * 0.34)} fill="none" stroke={colors.accent} strokeWidth="1" opacity="0.6" />}
          {style === 'notched' && <path d={`M${f(-w * 0.2)} ${f(-h * 0.55)}h${f(w * 0.4)}`} stroke="#7d88a8" strokeWidth="2" />}
        </>
      );
    case 'frill':
    default:
      return (
        <>
          <path d={`M${f(-w * 0.55)} 4L${f(-w * 0.35)} ${f(-h * 0.85)}L${f(-w * 0.05)} ${f(-h * 0.55)}L${f(w * 0.2)} ${f(-h)}L${f(w * 0.35)} ${f(-h * 0.5)}L${f(w * 0.55)} 4Z`} fill={colors.secondary} stroke={stroke} strokeWidth="1" />
          <path d={`M${f(-w * 0.35)} 2L${f(-w * 0.32)} ${f(-h * 0.7)}M${f(w * 0.2)} 2L${f(w * 0.18)} ${f(-h * 0.8)}`} stroke={colors.secondaryLight} strokeWidth="1" />
          {tuft}
          {notch}
        </>
      );
  }
}

export function Ears({ c }: { c: Ctx }): ReactElement | null {
  const { ears, plan } = c.look;
  if (!ears.form) return null;
  const h = plan.ears.size * 0.62;
  const w = plan.ears.size * 0.52;
  const side = (p: { x: number; y: number }, angle: number, flip: boolean) => (
    <g transform={`translate(${f(p.x)} ${f(p.y)}) rotate(${f(angle + 90 + (flip ? -8 : 8))})${flip ? ' scale(-1 1)' : ''}`}>
      <g className={flip ? 'g2-ear g2-ear-r' : 'g2-ear'}>{earShape(c, ears.form as string, ears.style, h, w)}</g>
    </g>
  );
  return (
    <g>
      {side(plan.ears.left, plan.ears.angleL, false)}
      {side(plan.ears.right, plan.ears.angleR, true)}
    </g>
  );
}

/* ------------------------------- horns ------------------------------ */

function hornShape(c: Ctx, form: string, style: string, h: number, w: number): ReactElement {
  const { colors } = c.look;
  const cyber = c.look.family === 'cyber';
  const bone = cyber ? '#aab4cc' : colors.secondaryLight;
  const stroke = colors.outline;
  const deco = (
    <>
      {style === 'ridged' && [0.25, 0.45, 0.65].map((k) => <path key={k} d={`M${f(-w * 0.45 * (1 - k))} ${f(-h * k)}h${f(w * 0.9 * (1 - k))}`} stroke={colors.bodyDeep} strokeWidth="1" opacity="0.6" />)}
      {style === 'twisted' && <path d={`M${f(-w * 0.3)} 0Q${f(w * 0.3)} ${f(-h * 0.25)} ${f(-w * 0.2)} ${f(-h * 0.5)}T${f(-w * 0.05)} ${f(-h * 0.9)}`} stroke={colors.bodyDeep} strokeWidth="1.2" fill="none" opacity="0.55" />}
      {style === 'glowtip' && <circle className="g2-pulse" cx="0" cy={f(-h * 0.95)} r={f(w * 0.3)} fill={colors.accent} opacity="0.9" />}
    </>
  );
  switch (form) {
    case 'nub':
      return (
        <>
          <path d={`M${f(-w / 2)} 4Q${f(-w / 2)} ${f(-h * 0.5)} 0 ${f(-h * 0.55)}Q${f(w / 2)} ${f(-h * 0.5)} ${f(w / 2)} 4Z`} fill={bone} stroke={stroke} strokeWidth="1" />
          {style === 'glowtip' && <circle className="g2-pulse" cx="0" cy={f(-h * 0.5)} r={f(w * 0.22)} fill={colors.accent} />}
        </>
      );
    case 'curved':
      return (
        <>
          <path d={`M${f(-w / 2)} 4Q${f(-w * 0.7)} ${f(-h * 0.8)} ${f(w * 0.9)} ${f(-h)}Q0 ${f(-h * 0.55)} ${f(w / 2)} 4Z`} fill={bone} stroke={stroke} strokeWidth="1" />
          {deco}
        </>
      );
    case 'ram':
      return (
        <>
          <path d={`M${f(-w * 0.5)} 4C${f(-w * 0.6)} ${f(-h * 0.9)} ${f(w * 1.6)} ${f(-h * 0.9)} ${f(w * 1.3)} ${f(-h * 0.1)}C${f(w * 1.1)} ${f(h * 0.25)} ${f(w * 0.5)} ${f(h * 0.05)} ${f(w * 0.7)} ${f(-h * 0.2)}C${f(w * 0.8)} ${f(-h * 0.45)} ${f(w * 0.2)} ${f(-h * 0.5)} ${f(w * 0.4)} 4Z`} fill={bone} stroke={stroke} strokeWidth="1" />
          {style === 'ridged' && [0.3, 0.55, 0.8].map((k) => <path key={k} d={`M${f(w * k * 1.2)} ${f(-h * 0.7 + k * h * 0.4)}l${f(w * 0.25)} ${f(-h * 0.1)}`} stroke={colors.bodyDeep} strokeWidth="1" opacity="0.6" />)}
          {style === 'glowtip' && <circle className="g2-pulse" cx={f(w * 0.75)} cy={f(-h * 0.2)} r={f(w * 0.25)} fill={colors.accent} />}
          {style === 'twisted' && <path d={`M0 0C${f(w * 0.2)} ${f(-h * 0.6)} ${f(w * 1.2)} ${f(-h * 0.7)} ${f(w * 1.1)} ${f(-h * 0.15)}`} stroke={colors.bodyDeep} strokeWidth="1" fill="none" opacity="0.5" />}
        </>
      );
    case 'antler':
      return (
        <g stroke={bone} strokeWidth={f(Math.max(2, w * 0.38))} strokeLinecap="round" fill="none">
          <path d={`M0 4L0 ${f(-h)}`} />
          <path d={`M0 ${f(-h * 0.45)}L${f(w * 1.1)} ${f(-h * 0.8)}`} />
          <path d={`M0 ${f(-h * 0.7)}L${f(-w * 0.9)} ${f(-h * 1.0)}`} />
          {style !== 'smooth' && <path d={`M${f(w * 0.55)} ${f(-h * 0.62)}L${f(w * 0.75)} ${f(-h * 1.05)}`} />}
          {style === 'glowtip' && <circle cx="0" cy={f(-h)} r={f(w * 0.28)} fill={colors.accent} stroke="none" className="g2-pulse" />}
          {style === 'twisted' && <path d={`M${f(-w * 0.9)} ${f(-h)}L${f(-w * 1.2)} ${f(-h * 1.2)}`} />}
        </g>
      );
    case 'unicorn':
      return (
        <>
          <path d={`M${f(-w * 0.55)} 4L0 ${f(-h * 1.35)}L${f(w * 0.55)} 4Z`} fill={bone} stroke={stroke} strokeWidth="1" />
          {(style === 'twisted' || style === 'ridged' ? [0.2, 0.4, 0.6, 0.8] : [0.3, 0.6]).map((k) => (
            <path key={k} d={`M${f(-w * 0.55 * (1 - k))} ${f(-h * 1.35 * k + 2)}L${f(w * 0.55 * (1 - k))} ${f(-h * 1.35 * k - (style === 'twisted' ? 4 : 0))}`} stroke={colors.accent} strokeWidth="1" opacity="0.75" />
          ))}
          {style === 'glowtip' && <circle className="g2-pulse" cx="0" cy={f(-h * 1.3)} r={f(w * 0.3)} fill={colors.accent} />}
        </>
      );
    case 'crystal':
      return (
        <>
          <path d={polygonPath([{ x: -w * 0.5, y: 4 }, { x: -w * 0.6, y: -h * 0.6 }, { x: 0, y: -h * 1.15 }, { x: w * 0.6, y: -h * 0.6 }, { x: w * 0.5, y: 4 }])} fill={colors.accent} opacity="0.88" stroke={colors.secondaryLight} strokeWidth="1" />
          <path d={polygonPath([{ x: -w * 0.1, y: 2 }, { x: -w * 0.2, y: -h * 0.6 }, { x: 0, y: -h * 1.05 }])} fill="#fff" opacity="0.5" />
          {style !== 'smooth' && <path d={polygonPath([{ x: w * 0.35, y: -h * 0.2 }, { x: w * 0.95, y: -h * 0.55 }, { x: w * 0.55, y: -h * 0.1 }])} fill={colors.accent} opacity="0.75" />}
          {style === 'glowtip' && <circle className="g2-pulse" cx="0" cy={f(-h * 1.1)} r={f(w * 0.35)} fill="#fff" opacity="0.7" />}
        </>
      );
    case 'spike':
      return (
        <>
          <path d={`M${f(-w * 0.45)} 4L${f(w * 0.1)} ${f(-h * 1.1)}L${f(w * 0.45)} 4Z`} fill={cyber ? '#8e99b4' : bone} stroke={stroke} strokeWidth="1" />
          {style !== 'smooth' && <path d={`M${f(w * 0.45)} 2L${f(w * 0.95)} ${f(-h * 0.5)}L${f(w * 0.65)} 4Z`} fill={cyber ? '#8e99b4' : bone} stroke={stroke} strokeWidth="0.8" />}
          {deco}
        </>
      );
    case 'crescent':
    default:
      return (
        <>
          <path d={`M${f(-w * 0.5)} 4C${f(-w * 0.9)} ${f(-h * 0.7)} ${f(-w * 0.2)} ${f(-h * 1.2)} ${f(w * 0.6)} ${f(-h * 1.05)}C${f(-w * 0.05)} ${f(-h * 0.85)} ${f(-w * 0.1)} ${f(-h * 0.3)} ${f(w * 0.4)} 4Z`} fill={colors.secondaryLight} stroke={stroke} strokeWidth="1" />
          {deco}
        </>
      );
  }
}

export function Horns({ c }: { c: Ctx }): ReactElement | null {
  const { horns, plan } = c.look;
  if (!horns.form) return null;
  const size = plan.horns.size;
  const h = size * 0.55;
  const w = size * 0.22;
  const one = (p: { x: number; y: number }, tilt: number, flip: boolean, k = 1) => (
    <g transform={`translate(${f(p.x)} ${f(p.y + 3)}) rotate(${f(tilt)})${flip ? ' scale(-1 1)' : ''}`}>{hornShape(c, horns.form as string, horns.style, h * k, w * k)}</g>
  );
  if (horns.form === 'unicorn') return one(plan.horns.center, 0, false, 1.1);
  return (
    <g>
      {horns.pairs === 2 && one({ x: plan.horns.left.x - size * 0.25, y: plan.horns.left.y + size * 0.2 }, -45, true, 0.7)}
      {horns.pairs === 2 && one({ x: plan.horns.right.x + size * 0.25, y: plan.horns.right.y + size * 0.2 }, 45, false, 0.7)}
      {one(plan.horns.left, -14, true)}
      {one(plan.horns.right, 14, false)}
    </g>
  );
}

/* ------------------------------- wings ------------------------------ */

function wingShape(c: Ctx, form: string, style: string, W: number): ReactElement {
  const { colors } = c.look;
  const stroke = colors.outline;
  const layered = style === 'layered';
  const swept = style === 'swept' ? 1.25 : 1;
  switch (form) {
    case 'feather':
      return (
        <>
          {(layered ? [0, 1, 2, 3] : [0, 1, 2]).map((i) => (
            <path
              key={i}
              d={`M0 0Q${f(-W * 0.5)} ${f(-W * (0.75 - i * 0.16) * swept)} ${f(-W * (1 - i * 0.1))} ${f(-W * (0.35 - i * 0.24))}Q${f(-W * (0.6 - i * 0.08))} ${f(W * (0.05 + i * 0.08))} 0 ${f(W * 0.18)}Z`}
              fill={i % 2 ? colors.secondaryLight : colors.secondary}
              stroke={stroke}
              strokeWidth="0.8"
              opacity={1 - i * 0.08}
            />
          ))}
          {[0.35, 0.55, 0.75].map((k) => <path key={k} d={`M${f(-W * k)} ${f(-W * 0.35)}l${f(-W * 0.1)} ${f(W * 0.18)}`} stroke={colors.secondaryShade} strokeWidth="0.8" />)}
        </>
      );
    case 'bat':
      return (
        <>
          <path d={`M0 0L${f(-W * 0.55)} ${f(-W * 0.7 * swept)}L${f(-W * 1.05)} ${f(-W * 0.35)}Q${f(-W * 0.85)} ${f(-W * 0.15)} ${f(-W * 0.78)} ${f(W * 0.05)}Q${f(-W * 0.55)} ${f(-W * 0.05)} ${f(-W * 0.45)} ${f(W * 0.18)}Q${f(-W * 0.25)} ${f(W * 0.05)} 0 ${f(W * 0.22)}Z`} fill={c.url('membrane')} stroke={stroke} strokeWidth="1" />
          <path d={`M0 0L${f(-W * 0.78)} ${f(W * 0.05)}M${f(-W * 0.55)} ${f(-W * 0.7 * swept)}L${f(-W * 0.45)} ${f(W * 0.18)}`} stroke={stroke} strokeWidth="1.1" opacity="0.6" />
          {layered && <path d={`M${f(-W * 0.55)} ${f(-W * 0.7)}l${f(-W * 0.08)} ${f(-W * 0.12)}`} stroke={stroke} strokeWidth="2" strokeLinecap="round" />}
        </>
      );
    case 'fairy':
      return (
        <>
          <ellipse cx={f(-W * 0.55)} cy={f(-W * 0.35 * swept)} rx={f(W * 0.55)} ry={f(W * 0.32)} transform={`rotate(-25 ${f(-W * 0.55)} ${f(-W * 0.35)})`} fill={c.url('wing')} stroke={colors.secondaryLight} strokeWidth="1" />
          <ellipse cx={f(-W * 0.4)} cy={f(W * 0.12)} rx={f(W * 0.36)} ry={f(W * 0.2)} transform={`rotate(20 ${f(-W * 0.4)} ${f(W * 0.12)})`} fill={c.url('wing')} stroke={colors.secondaryLight} strokeWidth="1" />
          {layered && <circle cx={f(-W * 0.7)} cy={f(-W * 0.42)} r={f(W * 0.08)} fill={colors.accent} opacity="0.8" />}
          <path d={`M${f(-W * 0.1)} ${f(-W * 0.05)}L${f(-W * 0.9)} ${f(-W * 0.55)}`} stroke={colors.secondaryLight} strokeWidth="0.8" opacity="0.7" />
        </>
      );
    case 'fin':
      return (
        <>
          <path d={`M0 0Q${f(-W * 0.4)} ${f(-W * 0.85 * swept)} ${f(-W * 0.95)} ${f(-W * 0.5)}Q${f(-W * 0.7)} ${f(-W * 0.1)} 0 ${f(W * 0.2)}Z`} fill={colors.secondary} stroke={stroke} strokeWidth="1" opacity="0.85" />
          {[0.3, 0.55, 0.8].map((k) => <path key={k} d={`M0 ${f(W * 0.05)}L${f(-W * 0.95 * k)} ${f(-W * 0.62 * k - W * 0.05)}`} stroke={colors.secondaryLight} strokeWidth="1" />)}
          {layered && <path d={`M0 ${f(W * 0.1)}Q${f(-W * 0.45)} ${f(W * 0.35)} ${f(-W * 0.6)} ${f(W * 0.05)}`} fill={colors.secondaryLight} opacity="0.7" />}
        </>
      );
    case 'mech':
      return (
        <>
          {(layered ? [0, 1, 2] : [0, 1]).map((i) => (
            <path key={i} d={polygonPath([{ x: 0, y: i * 5 }, { x: -W * (0.9 - i * 0.15), y: -W * (0.55 - i * 0.2) * swept }, { x: -W * (0.95 - i * 0.15), y: -W * (0.4 - i * 0.2) }, { x: -W * 0.1, y: i * 5 + 7 }])} fill={i ? '#7d88a8' : '#a3aec8'} stroke="#3b4258" strokeWidth="1" />
          ))}
          <path d={`M${f(-W * 0.2)} ${f(-W * 0.1)}L${f(-W * 0.8)} ${f(-W * 0.48)}`} stroke={colors.accent} strokeWidth="1.6" className="g2-led" />
        </>
      );
    case 'leaf':
      return (
        <>
          <path d={`M0 0Q${f(-W * 0.6)} ${f(-W * 0.9 * swept)} ${f(-W * 1.05)} ${f(-W * 0.35)}Q${f(-W * 0.55)} ${f(W * 0.15)} 0 0Z`} fill={colors.secondary} stroke={stroke} strokeWidth="1" />
          <path d={`M0 0Q${f(-W * 0.5)} ${f(-W * 0.4)} ${f(-W * 1.0)} ${f(-W * 0.37)}`} stroke={colors.secondaryShade} strokeWidth="1" fill="none" />
          {layered && <path d={`M0 4Q${f(-W * 0.5)} ${f(-W * 0.1)} ${f(-W * 0.7)} ${f(W * 0.2)}Q${f(-W * 0.3)} ${f(W * 0.3)} 0 4Z`} fill={colors.secondaryLight} stroke={stroke} strokeWidth="0.8" />}
        </>
      );
    case 'crystal':
      return (
        <>
          {(layered ? [0, 1, 2] : [0, 1]).map((i) => (
            <path key={i} d={polygonPath([{ x: 0, y: 0 }, { x: -W * (0.95 - i * 0.2), y: -W * (0.65 - i * 0.3) * swept }, { x: -W * (0.7 - i * 0.2), y: -W * (0.2 - i * 0.25) }])} fill={colors.accent} opacity={0.75 - i * 0.12} stroke={colors.secondaryLight} strokeWidth="1" />
          ))}
          <path d={polygonPath([{ x: -W * 0.1, y: -2 }, { x: -W * 0.85, y: -W * 0.6 }, { x: -W * 0.5, y: -W * 0.3 }])} fill="#fff" opacity="0.35" />
        </>
      );
    case 'flame':
    default:
      return (
        <>
          <path d={`M0 0C${f(-W * 0.3)} ${f(-W * 0.4)} ${f(-W * 0.55)} ${f(-W * 0.95 * swept)} ${f(-W * 1.1)} ${f(-W * 0.85 * swept)}C${f(-W * 0.85)} ${f(-W * 0.6)} ${f(-W * 1.05)} ${f(-W * 0.35)} ${f(-W * 0.95)} ${f(-W * 0.15)}C${f(-W * 0.8)} ${f(-W * 0.2)} ${f(-W * 0.7)} 0 ${f(-W * 0.5)} ${f(W * 0.15)}C${f(-W * 0.3)} ${f(W * 0.1)} ${f(-W * 0.1)} ${f(W * 0.15)} 0 ${f(W * 0.18)}Z`} fill={c.url('flame')} />
          <path d={`M0 2C${f(-W * 0.3)} ${f(-W * 0.2)} ${f(-W * 0.45)} ${f(-W * 0.55)} ${f(-W * 0.8)} ${f(-W * 0.6)}C${f(-W * 0.55)} ${f(-W * 0.25)} ${f(-W * 0.4)} ${f(W * 0.05)} 0 ${f(W * 0.1)}Z`} fill="#fff6d6" opacity="0.45" />
          {layered && <path d={`M0 4C${f(-W * 0.4)} ${f(W * 0.1)} ${f(-W * 0.7)} ${f(W * 0.35)} ${f(-W * 0.85)} ${f(W * 0.3)}C${f(-W * 0.5)} ${f(W * 0.45)} ${f(-W * 0.2)} ${f(W * 0.35)} 0 ${f(W * 0.25)}Z`} fill={c.url('flame')} opacity="0.85" />}
        </>
      );
  }
}

export function Wings({ c, ghost = false }: { c: Ctx; ghost?: boolean }): ReactElement | null {
  const { wings, plan, features } = c.look;
  if (!wings.form) return null;
  const W = plan.wings.span * (wings.style === 'small' ? 0.75 : 1);
  const rootX = 100 - (plan.wings.x - 100);
  const extra = features.has('p:extra-wings');
  const one = (flip: boolean, k: number, dy: number) => (
    <g transform={flip ? `translate(${f(200 - rootX)} ${f(plan.wings.y + dy)}) scale(-1 1)` : `translate(${f(rootX)} ${f(plan.wings.y + dy)})`}>
      <g className={flip ? 'g2-wing g2-wing-r' : 'g2-wing'} opacity={ghost || features.has('m:ghost-wings') ? 0.5 : 1}>
        <g transform={`scale(${k})`}>{wingShape(c, wings.form as string, wings.style, W)}</g>
      </g>
    </g>
  );
  return (
    <g>
      {extra && one(false, 0.75, W * 0.45)}
      {extra && one(true, 0.75, W * 0.45)}
      {one(false, 1, 0)}
      {one(true, 1, 0)}
    </g>
  );
}

/* ------------------------------- tails ------------------------------ */

function tailShape(c: Ctx, form: string, style: string, L0: number): ReactElement {
  const { colors } = c.look;
  const L = L0 * (style === 'long' ? 1.35 : 1);
  const stroke = colors.outline;
  const band = style === 'banded';
  switch (form) {
    case 'curl':
      return (
        <>
          <path d={`M-4 2C${f(L * 0.45)} ${f(L * 0.12)} ${f(L * 0.95)} ${f(-L * 0.15)} ${f(L * 0.95)} ${f(-L * 0.62)}C${f(L * 0.95)} ${f(-L * 0.98)} ${f(L * 0.45)} ${f(-L * 1.0)} ${f(L * 0.42)} ${f(-L * 0.72)}C${f(L * 0.4)} ${f(-L * 0.5)} ${f(L * 0.68)} ${f(-L * 0.48)} ${f(L * 0.7)} ${f(-L * 0.66)}`} fill="none" stroke={colors.body} strokeWidth={f(L * 0.17)} strokeLinecap="round" />
          {band && <path d={`M${f(L * 0.6)} ${f(-L * 0.05)}l${f(L * 0.12)} ${f(-L * 0.12)}M${f(L * 0.9)} ${f(-L * 0.4)}l${f(L * 0.15)} 0`} stroke={colors.secondary} strokeWidth={f(L * 0.14)} strokeLinecap="round" />}
          <circle cx={f(L * 0.7)} cy={f(-L * 0.66)} r={f(L * 0.11)} fill={colors.secondaryLight} />
        </>
      );
    case 'fluffy':
      return (
        <>
          <circle cx={f(L * 0.35)} cy={f(-L * 0.15)} r={f(L * 0.32)} fill={colors.secondaryLight} stroke={stroke} strokeWidth="1" />
          <circle cx={f(L * 0.62)} cy={f(-L * 0.42)} r={f(L * 0.28)} fill={band ? colors.secondary : colors.secondaryLight} stroke={stroke} strokeWidth="1" />
          {style === 'long' && <circle cx={f(L * 0.82)} cy={f(-L * 0.72)} r={f(L * 0.2)} fill={colors.secondaryLight} stroke={stroke} strokeWidth="1" />}
          <circle cx={f(L * 0.45)} cy={f(-L * 0.38)} r={f(L * 0.2)} fill={colors.bodyLight} opacity="0.7" />
        </>
      );
    case 'flame':
      return (
        <g className="g2-flicker">
          <path d={`M-4 4C${f(L * 0.5)} ${f(L * 0.1)} ${f(L * 0.6)} ${f(-L * 0.4)} ${f(L * 0.95)} ${f(-L)}C${f(L * 0.95)} ${f(-L * 0.45)} ${f(L * 0.75)} ${f(-L * 0.1)} ${f(L * 0.45)} ${f(L * 0.15)}Z`} fill={c.url('flame')} />
          <path d={`M0 2C${f(L * 0.4)} 0 ${f(L * 0.5)} ${f(-L * 0.3)} ${f(L * 0.7)} ${f(-L * 0.6)}C${f(L * 0.68)} ${f(-L * 0.25)} ${f(L * 0.5)} ${f(-L * 0.02)} ${f(L * 0.3)} ${f(L * 0.1)}Z`} fill="#fff6d6" opacity="0.6" />
          {band && <path d={`M${f(L * 0.55)} ${f(-L * 0.55)}C${f(L * 0.8)} ${f(-L * 0.8)} ${f(L * 1.1)} ${f(-L * 0.7)} ${f(L * 1.2)} ${f(-L * 1.05)}`} stroke={colors.accent} strokeWidth="2" fill="none" />}
        </g>
      );
    case 'fish':
      return (
        <>
          <path d={`M-4 0Q${f(L * 0.35)} ${f(-L * 0.05)} ${f(L * 0.5)} ${f(-L * 0.2)}`} stroke={colors.body} strokeWidth={f(L * 0.22)} fill="none" strokeLinecap="round" />
          <path d={`M${f(L * 0.45)} ${f(-L * 0.2)}L${f(L * 0.95)} ${f(-L * 0.75)}Q${f(L * 0.75)} ${f(-L * 0.2)} ${f(L * 1.0)} ${f(L * 0.25)}Z`} fill={colors.secondary} stroke={stroke} strokeWidth="1" opacity="0.92" />
          {band && [0.6, 0.8].map((k) => <path key={k} d={`M${f(L * 0.5)} ${f(-L * 0.2)}L${f(L * (0.5 + k * 0.45))} ${f(-L * (0.2 + k * 0.4))}`} stroke={colors.secondaryLight} strokeWidth="1" />)}
        </>
      );
    case 'wisp':
      return (
        <>
          <path className="g2-sway" d={`M-4 -4C${f(L * 0.5)} ${f(-L * 0.05)} ${f(L * 0.4)} ${f(-L * 0.7)} ${f(L * 1.05)} ${f(-L * 0.8)}C${f(L * 0.6)} ${f(-L * 0.45)} ${f(L * 0.75)} ${f(L * 0.1)} 0 ${f(L * 0.12)}Z`} fill={c.url('wing')} opacity="0.9" />
          {band && <circle cx={f(L * 1.05)} cy={f(-L * 0.8)} r={f(L * 0.08)} fill={colors.accent} />}
        </>
      );
    case 'spade':
      return (
        <>
          <path d={`M-4 0Q${f(L * 0.4)} ${f(L * 0.2)} ${f(L * 0.75)} ${f(-L * 0.35)}`} stroke={colors.bodyShade} strokeWidth={f(L * 0.1)} fill="none" strokeLinecap="round" />
          <path d={`M${f(L * 0.75)} ${f(-L * 0.35)}l${f(L * 0.05)} ${f(-L * 0.32)}l${f(L * 0.22)} ${f(L * 0.28)}l${f(-L * 0.12)} ${f(L * 0.02)}Z`} fill={band ? colors.accent : colors.secondary} stroke={stroke} strokeWidth="1" />
        </>
      );
    case 'club':
      return (
        <>
          <path d={`M-4 0Q${f(L * 0.4)} ${f(L * 0.15)} ${f(L * 0.8)} ${f(-L * 0.1)}`} stroke={colors.bodyShade} strokeWidth={f(L * 0.2)} fill="none" strokeLinecap="round" />
          <ellipse cx={f(L * 0.85)} cy={f(-L * 0.12)} rx={f(L * 0.22)} ry={f(L * 0.17)} fill={colors.secondaryShade} stroke={stroke} strokeWidth="1" />
          {band && [-1, 1].map((k) => <path key={k} d={`M${f(L * 0.85)} ${f(-L * 0.12 + k * L * 0.17)}l0 ${f(k * L * 0.1)}`} stroke={colors.secondaryLight} strokeWidth="2.4" strokeLinecap="round" />)}
        </>
      );
    case 'plume':
    default:
      return (
        <>
          {[0, 1, 2].map((i) => (
            <path key={i} className="g2-sway" d={`M-2 0Q${f(L * 0.4)} ${f(-L * (0.2 + i * 0.25))} ${f(L * (0.85 + i * 0.08))} ${f(-L * (0.35 + i * 0.3))}Q${f(L * 0.5)} ${f(-L * (0.05 + i * 0.15))} -2 4Z`} fill={i === 1 ? colors.secondary : colors.secondaryLight} stroke={stroke} strokeWidth="0.8" />
          ))}
          {band && <circle cx={f(L * 0.95)} cy={f(-L * 0.62)} r={f(L * 0.08)} fill={colors.accent} />}
        </>
      );
  }
}

export function Tail({ c, flip }: { c: Ctx; flip: boolean }): ReactElement | null {
  const { tail, plan } = c.look;
  if (!tail.form) return null;
  const { x, y, angle, len } = plan.tail;
  const mirrorX = 200 - x;
  const rot = angle < 0 || angle > 180 ? (angle > 180 ? angle - 180 : angle) : 0;
  const leftward = x < 100;
  const fx = flip ? !leftward : leftward;
  return (
    <g transform={`translate(${f(flip ? mirrorX : x)} ${f(y)})${fx ? ' scale(-1 1)' : ''} rotate(${f(rot * 0.3)})`}>
      <g className="g2-tail">{tailShape(c, tail.form, tail.style, len)}</g>
    </g>
  );
}
