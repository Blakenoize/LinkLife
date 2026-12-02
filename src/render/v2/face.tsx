/** Renderer v2 — faces: 8 eye forms × 4 pupils, eye mutations, expressions. */
import type { ReactElement } from 'react';
import type { Mood } from '../../core/simulation';
import { fmt, heartPath, polygonPath, starPoints } from '../geometry';
import type { Reaction } from '../CreatureSvg';
import type { Ctx } from './body';

const f = fmt;

type EyeState = 'open' | 'closed' | 'happy' | 'tired';

function scleraPath(form: string, x: number, y: number, s: number): string {
  switch (form) {
    case 'almond':
      return `M${f(x - s * 1.15)} ${f(y)}Q${f(x)} ${f(y - s * 1.35)} ${f(x + s * 1.15)} ${f(y)}Q${f(x)} ${f(y + s * 1.15)} ${f(x - s * 1.15)} ${f(y)}Z`;
    case 'droplet':
      return `M${f(x)} ${f(y - s * 1.3)}C${f(x + s * 1.2)} ${f(y - s * 0.2)} ${f(x + s * 1.0)} ${f(y + s)} ${f(x)} ${f(y + s)}C${f(x - s * 1.0)} ${f(y + s)} ${f(x - s * 1.2)} ${f(y - s * 0.2)} ${f(x)} ${f(y - s * 1.3)}Z`;
    case 'crescent':
      return `M${f(x - s * 1.1)} ${f(y + s * 0.1)}Q${f(x)} ${f(y - s * 1.6)} ${f(x + s * 1.1)} ${f(y + s * 0.1)}Q${f(x)} ${f(y + s * 0.95)} ${f(x - s * 1.1)} ${f(y + s * 0.1)}Z`;
    case 'wide':
      return `M${f(x - s * 1.25)} ${f(y)}a${f(s * 1.25)} ${f(s)} 0 1 0 ${f(s * 2.5)} 0a${f(s * 1.25)} ${f(s)} 0 1 0 ${f(-s * 2.5)} 0Z`;
    case 'star':
      return polygonPath(starPoints(x, y, s * 1.35, s * 0.8, 5));
    case 'sleepy':
    case 'round':
    default:
      return `M${f(x - s)} ${f(y)}a${f(s)} ${f(s * 1.05)} 0 1 0 ${f(s * 2)} 0a${f(s)} ${f(s * 1.05)} 0 1 0 ${f(-s * 2)} 0Z`;
  }
}

function PupilShape({ kind, x, y, s, color }: { kind: string; x: number; y: number; s: number; color: string }): ReactElement {
  switch (kind) {
    case 'slit':
      return <ellipse cx={f(x)} cy={f(y)} rx={f(s * 0.16)} ry={f(s * 0.62)} fill={color} />;
    case 'star':
      return <path d={polygonPath(starPoints(x, y, s * 0.5, s * 0.2, 4))} fill={color} />;
    case 'ring':
      return <circle cx={f(x)} cy={f(y)} r={f(s * 0.34)} fill="none" stroke={color} strokeWidth={f(s * 0.16)} />;
    default:
      return <circle cx={f(x)} cy={f(y)} r={f(s * 0.36)} fill={color} />;
  }
}

function Eye({ c, x, y, s, state, second }: { c: Ctx; x: number; y: number; s: number; state: EyeState; second: boolean }): ReactElement {
  const { colors, eyes } = c.look;
  if (state === 'closed') return <path d={`M${f(x - s)} ${f(y)}Q${f(x)} ${f(y + s * 0.8)} ${f(x + s)} ${f(y)}`} stroke={colors.pupil} strokeWidth={f(Math.max(1.8, s * 0.22))} fill="none" strokeLinecap="round" />;
  if (state === 'happy') return <path d={`M${f(x - s)} ${f(y + s * 0.35)}Q${f(x)} ${f(y - s * 0.85)} ${f(x + s)} ${f(y + s * 0.35)}`} stroke={colors.pupil} strokeWidth={f(Math.max(2, s * 0.24))} fill="none" strokeLinecap="round" />;
  const voidEye = eyes.style === 'void';
  const iris = second ? c.url('iris2') : c.url('iris');
  const sclera = scleraPath(eyes.form, x, y, s);
  const clip = c.id(`eye${Math.round(x * 10)}`);
  return (
    <g>
      {(eyes.style === 'glow' || c.look.plan.stage >= 4 || voidEye) && <circle cx={f(x)} cy={f(y)} r={f(s * 1.9)} fill={c.url('eyeGlow')} />}
      <clipPath id={clip}>
        <path d={sclera} />
      </clipPath>
      <path d={sclera} fill={voidEye ? '#07050f' : colors.sclera} />
      <g clipPath={`url(#${clip})`}>
        <circle cx={f(x)} cy={f(y + s * 0.08)} r={f(s * 0.82)} fill={voidEye ? 'none' : iris} />
        {eyes.style === 'crystal' && <path d={polygonPath([{ x, y: y - s * 0.8 }, { x: x + s * 0.7, y }, { x, y: y + s * 0.8 }, { x: x - s * 0.7, y }])} fill="#fff" opacity="0.35" />}
        {eyes.style === 'spiral' && <path d={`M${f(x)} ${f(y)}m0 ${f(-s * 0.1)}a${f(s * 0.15)} ${f(s * 0.15)} 0 1 1 0 ${f(s * 0.3)}a${f(s * 0.3)} ${f(s * 0.3)} 0 1 1 0 ${f(-s * 0.6)}a${f(s * 0.5)} ${f(s * 0.5)} 0 1 1 0 ${f(s * 1)}`} stroke={colors.pupil} strokeWidth="1.1" fill="none" />}
        {eyes.style !== 'spiral' && <PupilShape kind={eyes.pupil} x={x} y={y + s * 0.08} s={s} color={voidEye ? colors.accent : colors.pupil} />}
        {/* lower iris shine */}
        {!voidEye && <ellipse cx={f(x)} cy={f(y + s * 0.55)} rx={f(s * 0.5)} ry={f(s * 0.22)} fill={second ? colors.iris2Light : colors.irisLight} opacity="0.55" />}
        {state === 'tired' || eyes.form === 'sleepy' ? <rect x={f(x - s * 1.5)} y={f(y - s * 1.6)} width={f(s * 3)} height={f(s * (state === 'tired' ? 1.55 : 1.15))} fill={colors.body} /> : null}
      </g>
      <path d={sclera} fill="none" stroke={colors.pupil} strokeWidth={f(Math.max(1, s * 0.14))} />
      {eyes.style === 'starlit' ? (
        <path d={polygonPath(starPoints(x - s * 0.32, y - s * 0.35, s * 0.42, s * 0.13, 4))} fill="#fff" />
      ) : (
        <circle cx={f(x - s * 0.34)} cy={f(y - s * 0.36)} r={f(s * 0.27)} fill="#fff" />
      )}
      <circle cx={f(x + s * 0.3)} cy={f(y + s * 0.32)} r={f(s * 0.12)} fill="#fff" opacity="0.85" />
    </g>
  );
}

function Visor({ c, cx, cy, w, state }: { c: Ctx; cx: number; cy: number; w: number; state: EyeState }): ReactElement {
  const { colors } = c.look;
  const h = w * 0.36;
  const px = (dx: number, kind: 'eye' | 'happy' | 'closed') =>
    kind === 'eye' ? (
      <rect x={f(cx + dx - h * 0.22)} y={f(cy - h * 0.25)} width={f(h * 0.44)} height={f(h * 0.5)} rx="1.5" fill={colors.accent} className="g2-led" />
    ) : (
      <path d={kind === 'happy' ? `M${f(cx + dx - h * 0.28)} ${f(cy + h * 0.1)}l${f(h * 0.28)} ${f(-h * 0.25)}l${f(h * 0.28)} ${f(h * 0.25)}` : `M${f(cx + dx - h * 0.28)} ${f(cy)}h${f(h * 0.56)}`} stroke={colors.accent} strokeWidth="2" fill="none" strokeLinecap="round" />
    );
  const kind = state === 'closed' ? 'closed' : state === 'happy' ? 'happy' : 'eye';
  return (
    <g>
      <rect x={f(cx - w / 2)} y={f(cy - h / 2)} width={f(w)} height={f(h)} rx={f(h / 2)} fill="#0b1020" stroke={colors.outline} strokeWidth="1.2" />
      <rect x={f(cx - w / 2 + 2)} y={f(cy - h / 2 + 2)} width={f(w * 0.35)} height="2" rx="1" fill="#fff" opacity="0.25" />
      {px(-w * 0.2, kind)}
      {px(w * 0.2, kind)}
    </g>
  );
}

function Mouth({ c, mood, eating }: { c: Ctx; mood: Mood; eating: boolean }): ReactElement {
  const { colors, plan, features } = c.look;
  const x = plan.face.cx;
  const y = plan.face.cy + plan.face.r * 0.38;
  const w = plan.face.r * 0.18;
  const stroke = { stroke: colors.mouth, strokeWidth: 2, fill: 'none', strokeLinecap: 'round' as const };
  const fangs = features.has('m:fangs');
  const tusks = features.has('m:tusks');
  const extras = (
    <>
      {fangs && [-1, 1].map((k) => <path key={k} d={`M${f(x + k * w * 0.45)} ${f(y)}l${f(k * -1.2)} 3.6l${f(k * -1.6)} -3.4Z`} fill="#fff" />)}
      {tusks && [-1, 1].map((k) => <path key={`t${k}`} d={`M${f(x + k * w * 1.1)} ${f(y + 1)}q${f(k * 2)} ${f(-w * 0.9)} ${f(k * w * 0.4)} ${f(-w * 1.3)}`} stroke="#f6efdc" strokeWidth="2.6" fill="none" strokeLinecap="round" />)}
      {features.has('m:tentacles') && [-2, -1, 1, 2].map((k) => <path key={`n${k}`} className="g2-sway" d={`M${f(x + k * w * 0.45)} ${f(y + 2)}q${f(k * 1.5)} ${f(w * 0.9)} 0 ${f(w * 1.8)}`} stroke={colors.secondary} strokeWidth="2.4" fill="none" strokeLinecap="round" />)}
    </>
  );
  if (eating) return <g><ellipse className="g2-chomp" cx={f(x)} cy={f(y + 2)} rx={f(w * 0.75)} ry={f(w * 0.6)} fill={colors.mouth} />{extras}</g>;
  let mouth: ReactElement;
  switch (mood) {
    case 'happy':
      mouth = (
        <g>
          <path d={`M${f(x - w)} ${f(y - 1)}Q${f(x)} ${f(y + w * 1.5)} ${f(x + w)} ${f(y - 1)}Z`} fill={colors.mouth} />
          <path d={`M${f(x - w * 0.5)} ${f(y + w * 0.5)}Q${f(x)} ${f(y + w * 0.1)} ${f(x + w * 0.5)} ${f(y + w * 0.5)}Q${f(x)} ${f(y + w * 1)} ${f(x - w * 0.5)} ${f(y + w * 0.5)}Z`} fill="#ff8fa8" />
        </g>
      );
      break;
    case 'sad':
    case 'unwell':
      mouth = <path d={`M${f(x - w)} ${f(y + w * 0.5)}Q${f(x)} ${f(y - w * 0.4)} ${f(x + w)} ${f(y + w * 0.5)}`} {...stroke} />;
      break;
    case 'hungry':
      mouth = <ellipse cx={f(x)} cy={f(y + 1)} rx={f(w * 0.45)} ry={f(w * 0.55)} fill={colors.mouth} />;
      break;
    case 'tired':
      mouth = <path d={`M${f(x - w * 0.8)} ${f(y + 1)}q${f(w * 0.4)} -2 ${f(w * 0.8)} 0t${f(w * 0.8)} 0`} {...stroke} />;
      break;
    case 'sleeping':
      mouth = <ellipse cx={f(x)} cy={f(y + 1)} rx={f(w * 0.28)} ry={f(w * 0.32)} fill={colors.mouth} opacity="0.8" />;
      break;
    default:
      mouth = c.look.anim.grumpy ? (
        <path d={`M${f(x - w * 0.8)} ${f(y + 1)}h${f(w * 1.6)}`} {...stroke} />
      ) : (
        <path d={`M${f(x - w)} ${f(y)}Q${f(x - w * 0.5)} ${f(y + w * 0.7)} ${f(x)} ${f(y)}Q${f(x + w * 0.5)} ${f(y + w * 0.7)} ${f(x + w)} ${f(y)}`} {...stroke} />
      );
  }
  return (
    <g>
      {mouth}
      {extras}
    </g>
  );
}

function FaceMark({ c }: { c: Ctx }): ReactElement | null {
  const { features, plan, colors } = c.look;
  const x = plan.face.cx;
  const y = plan.face.cy - plan.face.r * 0.5;
  const s = plan.face.r * 0.12;
  if (features.has('m:heart-mark')) return <path d={heartPath(x, y, s)} fill={colors.cheek.replace(/\/ [\d.]+\)/, ')')} />;
  if (features.has('m:moon-mark')) return <path d={`M${f(x + s * 0.4)} ${f(y - s)}A${f(s)} ${f(s)} 0 1 0 ${f(x + s * 0.4)} ${f(y + s)}A${f(s * 0.75)} ${f(s * 0.75)} 0 1 1 ${f(x + s * 0.4)} ${f(y - s)}Z`} fill={colors.secondaryLight} />;
  if (features.has('m:sun-mark'))
    return (
      <g stroke="#ffd36b" strokeWidth="1.4" strokeLinecap="round">
        <circle cx={f(x)} cy={f(y)} r={f(s * 0.6)} fill="#ffd36b" />
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4;
          return <path key={i} d={`M${f(x + Math.cos(a) * s * 0.95)} ${f(y + Math.sin(a) * s * 0.95)}L${f(x + Math.cos(a) * s * 1.4)} ${f(y + Math.sin(a) * s * 1.4)}`} />;
        })}
      </g>
    );
  if (features.has('m:scar')) return <path d={`M${f(x + plan.face.r * 0.35)} ${f(y - s)}l${f(-s * 0.6)} ${f(s * 1.1)}l${f(s * 0.7)} 0l${f(-s * 0.7)} ${f(s * 1.2)}`} stroke="#fff3a6" strokeWidth="1.6" fill="none" strokeLinejoin="round" />;
  return null;
}

export function Face({ c, mood, reaction }: { c: Ctx; mood: Mood; reaction: Reaction | null }): ReactElement {
  const { plan, eyes, colors, features } = c.look;
  const { face } = plan;
  const ey = face.cy - face.r * 0.08;
  const state: EyeState = mood === 'sleeping' ? 'closed' : reaction === 'pet' || reaction === 'play' ? 'happy' : mood === 'tired' || mood === 'unwell' ? 'tired' : 'open';
  const visor = eyes.form === 'visor';
  const compound = eyes.style === 'compound' || features.has('p:compound');
  const s = eyes.size;
  const cheekY = ey + s * 1.4;
  const cheekX = Math.max(eyes.spacing * 1.35, s * 1.5);
  const sad = mood === 'sad' || mood === 'unwell';
  const browAngry = c.look.anim.grumpy && !sad && state === 'open';
  return (
    <g className="g2-face">
      {visor ? (
        <Visor c={c} cx={face.cx} cy={ey} w={face.r * 1.25} state={state} />
      ) : compound && state === 'open' ? (
        <g>
          {[-1, 1].map((side) =>
            [0, 1, 2, 3, 4, 5, 6].map((i) => {
              const a = (i / 6) * Math.PI * 2;
              const r = i === 6 ? 0 : s * 0.55;
              const x = face.cx + side * eyes.spacing + Math.cos(a) * r;
              const y = ey + Math.sin(a) * r;
              return <circle key={`${side}${i}`} cx={f(x)} cy={f(y)} r={f(s * 0.3)} fill={c.url('iris')} stroke={colors.pupil} strokeWidth="0.8" />;
            }),
          )}
        </g>
      ) : (
        <g className={state === 'open' ? 'g2-blink' : undefined}>
          {eyes.count === 1 ? (
            <Eye c={c} x={face.cx} y={ey} s={s * 1.6} state={state} second={false} />
          ) : (
            <>
              <Eye c={c} x={face.cx - eyes.spacing} y={ey} s={s} state={state} second={false} />
              <Eye c={c} x={face.cx + eyes.spacing} y={ey} s={s} state={state} second />
            </>
          )}
          {eyes.count === 3 && <Eye c={c} x={face.cx} y={ey - face.r * 0.42} s={s * 0.62} state={state} second={false} />}
        </g>
      )}
      {(sad || browAngry) && (
        <g stroke={colors.pupil} strokeWidth="1.8" strokeLinecap="round" opacity="0.75">
          {[-1, 1].map((k) => (
            <path
              key={k}
              d={
                sad
                  ? `M${f(face.cx + k * (eyes.spacing + s))} ${f(ey - s * 1.5)}L${f(face.cx + k * (eyes.spacing - s * 0.6))} ${f(ey - s * 1.9)}`
                  : `M${f(face.cx + k * (eyes.spacing + s))} ${f(ey - s * 1.75)}L${f(face.cx + k * (eyes.spacing - s * 0.6))} ${f(ey - s * 1.3)}`
              }
            />
          ))}
        </g>
      )}
      {mood === 'sad' && <path className="g2-tear" d={`M${f(face.cx - eyes.spacing + s * 0.6)} ${f(ey + s)}q-2 4 0 6q2 -2 0 -6Z`} fill="#9fd8ff" />}
      {!visor && (
        <>
          <ellipse cx={f(face.cx - cheekX)} cy={f(cheekY)} rx={f(s * 0.75)} ry={f(s * 0.42)} fill={colors.cheek} opacity={reaction === 'pet' ? 1 : 0.75} />
          <ellipse cx={f(face.cx + cheekX)} cy={f(cheekY)} rx={f(s * 0.75)} ry={f(s * 0.42)} fill={colors.cheek} opacity={reaction === 'pet' ? 1 : 0.75} />
        </>
      )}
      {features.has('m:cheek-fluff') &&
        [-1, 1].map((k) => (
          <path key={k} d={`M${f(face.cx + k * cheekX * 1.25)} ${f(cheekY - s)}l${f(k * s * 0.9)} ${f(s * 0.3)}l${f(-k * s * 0.5)} ${f(s * 0.4)}l${f(k * s * 0.7)} ${f(s * 0.5)}l${f(-k * s * 1.1)} ${f(s * 0.2)}Z`} fill={colors.bodyLight} />
        ))}
      {features.has('m:freckles') &&
        [-1, 1].map((side) => [0, 1, 2].map((i) => <circle key={`${side}${i}`} cx={f(face.cx + side * (cheekX + (i - 1) * s * 0.45))} cy={f(cheekY - s * 0.15 + (i % 2) * 2)} r="0.9" fill={colors.secondaryLight} />))}
      <FaceMark c={c} />
      {!visor && <Mouth c={c} mood={mood} eating={reaction === 'eat'} />}
    </g>
  );
}
