/** Renderer v2 — bodies: shading, surface textures, patterns, limbs. */
import type { ReactElement, ReactNode } from 'react';
import { createRng2 } from '../../core/genesis/rng';
import { fmt, polygonPath, starPoints } from '../geometry';
import type { Look } from './look';
import { at, shapePath, type Ellipse, type Limb } from './plan';

export interface Ctx {
  look: Look;
  id: (name: string) => string;
  url: (name: string) => string;
}

const f = fmt;

/** A lit body part: gradient fill, ambient occlusion, rim light, specular. */
export function LitShape({ c, e, gradient = 'body', clip, children, className }: { c: Ctx; e: Ellipse; gradient?: string; clip: string; children?: ReactNode; className?: string }): ReactElement {
  const d = shapePath(e);
  const { colors, bodyOpacity } = c.look;
  const neon = c.look.finish === 'neon';
  return (
    <g className={className} opacity={bodyOpacity}>
      <clipPath id={c.id(clip)}>
        <path d={d} />
      </clipPath>
      <path d={d} fill={c.url(gradient)} />
      <g clipPath={c.url(clip)}>
        {children}
        {/* ambient occlusion at the bottom */}
        <ellipse cx={f(e.cx)} cy={f(e.cy + e.ry * 0.95)} rx={f(e.rx * 1.1)} ry={f(e.ry * 0.55)} fill={c.url('ao')} />
        {/* soft specular highlight */}
        <ellipse cx={f(e.cx - e.rx * 0.35)} cy={f(e.cy - e.ry * 0.5)} rx={f(e.rx * 0.32)} ry={f(e.ry * 0.17)} fill="#fff" opacity={c.look.finish === 'metallic' || c.look.finish === 'gold' || c.look.finish === 'silver' ? 0.55 : 0.22} transform={`rotate(-24 ${f(e.cx - e.rx * 0.35)} ${f(e.cy - e.ry * 0.5)})`} />
      </g>
      <path d={d} fill="none" stroke={c.url('rim')} strokeWidth="2.2" opacity="0.65" />
      <path d={d} fill="none" stroke={neon ? colors.accent : colors.outline} strokeWidth={neon ? 2.6 : 1.3} />
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Surface textures & finishes                                        */
/* ------------------------------------------------------------------ */

export function Texture({ c, e, kind }: { c: Ctx; e: Ellipse; kind: string }): ReactElement | null {
  const { colors } = c.look;
  const R = Math.max(e.rx, e.ry);
  switch (kind) {
    case 'fur': {
      const rng = createRng2(Math.round(e.cx * 7 + e.cy * 13));
      return (
        <g stroke={colors.bodyShade} strokeWidth="1.1" strokeLinecap="round" fill="none" opacity="0.55">
          {Array.from({ length: 26 }, (_, i) => {
            const a = rng.float() * Math.PI * 2;
            const d = 0.2 + rng.float() * 0.7;
            const x = e.cx + Math.cos(a) * d * e.rx;
            const y = e.cy + Math.sin(a) * d * e.ry;
            const l = R * 0.08;
            return <path key={i} d={`M${f(x)} ${f(y)}q${f(l * 0.4)} ${f(l * 0.6)} ${f(l * 0.1)} ${f(l * 1.2)}`} />;
          })}
        </g>
      );
    }
    case 'scales':
      return <rect x={f(e.cx - e.rx * 1.2)} y={f(e.cy - e.ry * 1.2)} width={f(e.rx * 2.4)} height={f(e.ry * 2.4)} fill={c.url('scales')} opacity="0.5" />;
    case 'feathers':
      return <rect x={f(e.cx - e.rx * 1.2)} y={f(e.cy - e.ry * 1.2)} width={f(e.rx * 2.4)} height={f(e.ry * 2.4)} fill={c.url('feathers')} opacity="0.45" />;
    case 'facets': {
      const pts = Array.from({ length: 8 }, (_, i) => at(e, -90 + i * 45));
      return (
        <g>
          {pts.map((p, i) => {
            const q = pts[(i + 1) % pts.length] as { x: number; y: number };
            return <path key={i} d={polygonPath([{ x: e.cx, y: e.cy - e.ry * 0.1 }, p, q])} fill={i % 2 ? '#fff' : colors.bodyDeep} opacity={i % 2 ? 0.16 : 0.18} />;
          })}
          {pts.map((p, i) => (
            <path key={`l${i}`} d={`M${f(e.cx)} ${f(e.cy - e.ry * 0.1)}L${f(p.x)} ${f(p.y)}`} stroke="#fff" strokeWidth="0.8" opacity="0.35" />
          ))}
        </g>
      );
    }
    case 'panels':
      return (
        <g fill="none" stroke={colors.bodyDeep} strokeWidth="1.1" opacity="0.6">
          <path d={`M${f(e.cx - e.rx)} ${f(e.cy + e.ry * 0.25)}H${f(e.cx + e.rx)}`} />
          <path d={`M${f(e.cx - e.rx * 0.45)} ${f(e.cy - e.ry)}V${f(e.cy + e.ry * 0.25)}`} />
          {[-0.75, 0.75].map((k) => (
            <circle key={k} cx={f(e.cx + k * e.rx * 0.8)} cy={f(e.cy + e.ry * 0.5)} r="1.6" fill={colors.secondaryLight} />
          ))}
          <path d={`M${f(e.cx - e.rx * 0.6)} ${f(e.cy + e.ry * 0.55)}h${f(e.rx * 1.2)}`} stroke={colors.accent} strokeWidth="1.6" opacity="0.9" className="g2-led" />
        </g>
      );
    case 'spots':
      return (
        <g fill={colors.secondary} opacity="0.55">
          {c.look.pattern.dots.slice(0, 6).map((d, i) => (
            <circle key={i} cx={f(d.x)} cy={f(d.y)} r={f(d.r * 1.1)} />
          ))}
        </g>
      );
    default:
      return null;
  }
}

export function Finish({ c, e }: { c: Ctx; e: Ellipse }): ReactElement | null {
  const { finish, colors, pattern } = c.look;
  const R = Math.max(e.rx, e.ry);
  switch (finish) {
    case 'galaxy':
    case 'starry':
      return (
        <g>
          <ellipse cx={f(e.cx + e.rx * 0.2)} cy={f(e.cy)} rx={f(e.rx * 0.9)} ry={f(e.ry * 0.5)} fill={c.url('nebula')} opacity="0.75" transform={`rotate(-25 ${f(e.cx)} ${f(e.cy)})`} />
          {pattern.dots.map((d, i) => (
            <path key={i} className="g2-twinkle" style={{ animationDelay: `${f(d.delay)}s` }} d={polygonPath(starPoints(d.x, d.y, 1.6 + (i % 3), 0.5, 4))} fill="#fff" />
          ))}
        </g>
      );
    case 'rainbow':
    case 'prismatic':
    case 'aurora':
    case 'holo':
      return <rect className={finish === 'prismatic' || finish === 'holo' ? 'g2-prism' : undefined} x={f(e.cx - e.rx * 1.2)} y={f(e.cy - e.ry * 1.2)} width={f(e.rx * 2.4)} height={f(e.ry * 2.4)} fill={c.url('rainbow')} opacity={finish === 'rainbow' ? 0.45 : 0.3} />;
    case 'lava':
      return (
        <g stroke={colors.accent} strokeWidth="1.6" fill="none" strokeLinecap="round" className="g2-pulse">
          <path d={`M${f(e.cx - e.rx * 0.8)} ${f(e.cy - e.ry * 0.2)}l${f(R * 0.3)} ${f(R * 0.15)}l${f(R * 0.25)} ${f(-R * 0.2)}l${f(R * 0.3)} ${f(R * 0.25)}`} />
          <path d={`M${f(e.cx - e.rx * 0.4)} ${f(e.cy + e.ry * 0.4)}l${f(R * 0.25)} ${f(-R * 0.15)}l${f(R * 0.35)} ${f(R * 0.1)}`} />
        </g>
      );
    case 'rime':
      return (
        <g stroke="#e9fbff" strokeWidth="1" fill="none" opacity="0.8">
          {pattern.dots.slice(0, 5).map((d, i) => (
            <path key={i} d={`M${f(d.x - 3)} ${f(d.y)}h6M${f(d.x)} ${f(d.y - 3)}v6M${f(d.x - 2)} ${f(d.y - 2)}l4 4M${f(d.x + 2)} ${f(d.y - 2)}l-4 4`} />
          ))}
        </g>
      );
    case 'marble':
      return (
        <g stroke={colors.secondary} fill="none" strokeWidth="1.2" opacity="0.6">
          <path d={`M${f(e.cx - e.rx)} ${f(e.cy - e.ry * 0.3)}c${f(R * 0.5)} ${f(R * 0.2)} ${f(R * 0.6)} ${f(-R * 0.3)} ${f(R * 1.1)} ${f(R * 0.1)}s${f(R * 0.5)} ${f(R * 0.4)} ${f(R * 0.9)} ${f(R * 0.2)}`} />
          <path d={`M${f(e.cx - e.rx * 0.6)} ${f(e.cy + e.ry * 0.5)}c${f(R * 0.3)} ${f(-R * 0.2)} ${f(R * 0.7)} ${f(R * 0.1)} ${f(R * 1.2)} ${f(-R * 0.25)}`} />
        </g>
      );
    case 'moss':
      return (
        <g fill={colors.secondary}>
          {pattern.dots.slice(0, 7).map((d, i) => (
            <circle key={i} cx={f(d.x)} cy={f(Math.min(d.y, e.cy))} r={f(d.r * 1.4)} opacity="0.75" />
          ))}
        </g>
      );
    case 'coral':
      return (
        <g fill="#fff" opacity="0.35">
          {pattern.dots.slice(0, 6).map((d, i) => (
            <circle key={i} cx={f(d.x)} cy={f(d.y)} r={f(d.r * 0.6)} />
          ))}
        </g>
      );
    case 'diamond':
      return (
        <g>
          {pattern.dots.map((d, i) => (
            <path key={i} className="g2-twinkle" style={{ animationDelay: `${f(d.delay)}s` }} d={polygonPath([{ x: d.x, y: d.y - 4 }, { x: d.x + 3, y: d.y }, { x: d.x, y: d.y + 4 }, { x: d.x - 3, y: d.y }])} fill="#fff" opacity="0.8" />
          ))}
        </g>
      );
    case 'sunburst':
      return <circle cx={f(e.cx)} cy={f(e.cy)} r={f(R)} fill={c.url('sunburst')} opacity="0.55" />;
    case 'copper':
      return (
        <g fill={colors.secondary} opacity="0.55">
          {pattern.dots.slice(0, 5).map((d, i) => (
            <ellipse key={i} cx={f(d.x)} cy={f(d.y)} rx={f(d.r * 1.6)} ry={f(d.r)} />
          ))}
        </g>
      );
    default:
      return null;
  }
}

/* ------------------------------------------------------------------ */
/* Patterns: 12 motifs × 4 placements                                 */
/* ------------------------------------------------------------------ */

export function Pattern({ c, torso, head }: { c: Ctx; torso: Ellipse; head: Ellipse | null }): ReactElement | null {
  const { motif, placement, dots } = c.look.pattern;
  if (!motif) return null;
  const { colors } = c.look;
  const host = placement === 'face' ? (head ?? torso) : torso;
  const R = Math.max(host.rx, host.ry);
  // Region of the placement, in host space.
  const region =
    placement === 'back'
      ? { y0: host.cy - host.ry, y1: host.cy, x0: host.cx - host.rx, x1: host.cx + host.rx }
      : placement === 'sides'
        ? { y0: host.cy - host.ry * 0.4, y1: host.cy + host.ry * 0.6, x0: host.cx - host.rx, x1: host.cx + host.rx }
        : placement === 'face'
          ? { y0: host.cy - host.ry * 0.7, y1: host.cy + host.ry * 0.2, x0: host.cx - host.rx * 0.9, x1: host.cx + host.rx * 0.9 }
          : { y0: host.cy - host.ry, y1: host.cy + host.ry, x0: host.cx - host.rx, x1: host.cx + host.rx };
  const inRegion = dots.filter((d) => {
    const y = host.cy + (d.y - c.look.plan.torso.cy) * (host.ry / c.look.plan.torso.ry);
    const x = host.cx + (d.x - c.look.plan.torso.cx) * (host.rx / c.look.plan.torso.rx);
    if (placement === 'sides' && Math.abs(x - host.cx) < host.rx * 0.35) return false;
    return y >= region.y0 && y <= region.y1 && x >= region.x0 && x <= region.x1;
  });
  const map = (d: { x: number; y: number }) => ({
    x: host.cx + (d.x - c.look.plan.torso.cx) * (host.rx / c.look.plan.torso.rx),
    y: host.cy + (d.y - c.look.plan.torso.cy) * (host.ry / c.look.plan.torso.ry),
  });
  const bandYs = placement === 'back' ? [-0.75, -0.45] : placement === 'face' ? [-0.4] : placement === 'sides' ? [0.05, 0.35] : [-0.55, -0.1, 0.35];
  const clip = placement === 'face' && head ? c.url('headclip') : c.url('torsoclip');
  let body: ReactElement;
  switch (motif) {
    case 'spots':
      body = (
        <g fill={colors.secondary} opacity="0.7">
          {inRegion.map((d, i) => {
            const p = map(d);
            return <ellipse key={i} cx={f(p.x)} cy={f(p.y)} rx={f(d.r * 1.15)} ry={f(d.r)} transform={`rotate(${f(d.rot)} ${f(p.x)} ${f(p.y)})`} />;
          })}
        </g>
      );
      break;
    case 'stars':
      body = (
        <g fill={colors.secondaryLight}>
          {inRegion.map((d, i) => {
            const p = map(d);
            return <path key={i} className="g2-twinkle" style={{ animationDelay: `${f(d.delay)}s` }} d={polygonPath(starPoints(p.x, p.y, d.r * 1.4, d.r * 0.5, 4))} />;
          })}
        </g>
      );
      break;
    case 'stripes':
      body = (
        <g stroke={colors.secondary} strokeWidth={f(R * 0.1)} strokeLinecap="round" fill="none" opacity="0.75">
          {[-0.5, 0, 0.5].map((k) => (
            <path key={k} d={`M${f(host.cx + k * host.rx - R * 0.1)} ${f(region.y0)}Q${f(host.cx + k * host.rx * 1.25)} ${f((region.y0 + region.y1) / 2)} ${f(host.cx + k * host.rx * 1.05)} ${f(region.y1)}`} />
          ))}
        </g>
      );
      break;
    case 'belly':
      body = <ellipse cx={f(host.cx)} cy={f(placement === 'back' ? host.cy - host.ry * 0.45 : placement === 'face' ? host.cy + host.ry * 0.3 : host.cy + host.ry * 0.4)} rx={f(host.rx * (placement === 'sides' ? 0.85 : 0.6))} ry={f(host.ry * 0.45)} fill={colors.belly} opacity="0.9" />;
      break;
    case 'bands':
      body = (
        <g stroke={colors.secondary} strokeWidth={f(R * 0.09)} fill="none" opacity="0.75">
          {bandYs.map((k) => (
            <path key={k} d={`M${f(host.cx - host.rx * 1.1)} ${f(host.cy + host.ry * k)}q${f(host.rx * 0.55)} ${f(-R * 0.12)} ${f(host.rx * 1.1)} 0t${f(host.rx * 1.1)} 0`} />
          ))}
        </g>
      );
      break;
    case 'rings':
      body = (
        <g fill="none" stroke={colors.accent} strokeWidth="1.5" opacity="0.85">
          {inRegion.slice(0, 4).map((d, i) => {
            const p = map(d);
            return (
              <g key={i}>
                <circle cx={f(p.x)} cy={f(p.y)} r={f(d.r * 1.6)} />
                <circle cx={f(p.x)} cy={f(p.y)} r={f(d.r * 0.6)} fill={colors.accent} />
              </g>
            );
          })}
        </g>
      );
      break;
    case 'scales':
      body = <rect x={f(region.x0)} y={f(region.y0)} width={f(region.x1 - region.x0)} height={f(region.y1 - region.y0)} fill={c.url('scales2')} opacity="0.7" />;
      break;
    case 'fur':
      body = (
        <g stroke={colors.secondaryShade} strokeWidth="1.3" strokeLinecap="round" fill="none" opacity="0.7">
          {inRegion.concat(inRegion.map((d) => ({ ...d, x: d.x + 6, y: d.y + 4 }))).map((d, i) => {
            const p = map(d);
            return <path key={i} d={`M${f(p.x)} ${f(p.y)}q2 3 0 6M${f(p.x + 3)} ${f(p.y - 1)}q2 3 0 6`} />;
          })}
        </g>
      );
      break;
    case 'feathers':
      body = <rect x={f(region.x0)} y={f(region.y0)} width={f(region.x1 - region.x0)} height={f(region.y1 - region.y0)} fill={c.url('feathers2')} opacity="0.75" />;
      break;
    case 'circuits':
      body = (
        <g stroke={colors.accent} strokeWidth="1.2" fill="none" className="g2-led">
          {inRegion.slice(0, 5).map((d, i) => {
            const p = map(d);
            return (
              <g key={i}>
                <path d={`M${f(p.x)} ${f(p.y)}h${f(R * 0.2)}v${f(R * 0.12)}h${f(R * 0.12)}`} />
                <circle cx={f(p.x)} cy={f(p.y)} r="1.4" fill={colors.accent} />
              </g>
            );
          })}
        </g>
      );
      break;
    case 'veins':
      body = (
        <g stroke={colors.accent} strokeWidth="1.3" fill="none" strokeLinecap="round" className="g2-pulse" opacity="0.85">
          {inRegion.slice(0, 4).map((d, i) => {
            const p = map(d);
            return <path key={i} d={`M${f(p.x)} ${f(p.y)}q${f(R * 0.1)} ${f(R * 0.12)} ${f(R * 0.22)} ${f(R * 0.05)}m${f(-R * 0.12)} 0l${f(R * 0.04)} ${f(R * 0.14)}`} />;
          })}
        </g>
      );
      break;
    case 'runes':
      body = (
        <g stroke={colors.accent} strokeWidth="1.3" fill="none" className="g2-pulse">
          {inRegion.slice(0, 4).map((d, i) => {
            const p = map(d);
            const s = d.r * 1.3;
            return <path key={i} d={i % 2 ? `M${f(p.x - s)} ${f(p.y + s)}L${f(p.x)} ${f(p.y - s)}L${f(p.x + s)} ${f(p.y + s)}M${f(p.x - s * 0.5)} ${f(p.y + s * 0.2)}h${f(s)}` : `M${f(p.x)} ${f(p.y - s)}v${f(s * 2)}M${f(p.x)} ${f(p.y - s * 0.3)}l${f(s)} ${f(-s * 0.6)}M${f(p.x)} ${f(p.y + s * 0.2)}l${f(-s)} ${f(-s * 0.6)}`} />;
          })}
        </g>
      );
      break;
  }
  return <g clipPath={clip}>{body}</g>;
}

/* ------------------------------------------------------------------ */
/* Limbs                                                              */
/* ------------------------------------------------------------------ */

export function LimbShape({ c, l }: { c: Ctx; l: Limb }): ReactElement {
  const { colors } = c.look;
  const a = (l.angle * Math.PI) / 180;
  const ex = l.x + Math.cos(a) * l.len;
  const ey = l.y + Math.sin(a) * l.len;
  const fill = l.back ? colors.bodyShade : c.url('limb');
  const stroke = colors.outline;
  const cls = l.kind === 'arm' || l.kind === 'pseudopod' ? (l.x < 100 ? 'g2-arm g2-arm-l' : 'g2-arm g2-arm-r') : 'g2-leg';
  switch (l.kind) {
    case 'leg':
    case 'stump':
      return (
        <g className={cls}>
          <path d={`M${f(l.x)} ${f(l.y)}L${f(ex)} ${f(ey)}`} stroke={fill} strokeWidth={f(l.width)} strokeLinecap="round" />
          <path d={`M${f(l.x)} ${f(l.y)}L${f(ex)} ${f(ey)}`} stroke={stroke} strokeWidth={f(l.width + 1.2)} strokeLinecap="round" opacity="0.35" style={{ mixBlendMode: 'multiply' }} />
          <path d={`M${f(l.x)} ${f(l.y)}L${f(ex)} ${f(ey)}`} stroke={fill} strokeWidth={f(l.width - 0.6)} strokeLinecap="round" />
          <ellipse cx={f(ex)} cy={f(ey + l.width * 0.12)} rx={f(l.width * 0.62)} ry={f(l.width * 0.34)} fill={l.back ? colors.bodyDeep : colors.bodyShade} />
          {!l.back && c.look.features.has('p:claws') && [-1, 0, 1].map((k) => <path key={k} d={`M${f(ex + k * l.width * 0.28)} ${f(ey + l.width * 0.3)}l0 ${f(l.width * 0.25)}`} stroke="#f5efe0" strokeWidth="1.6" strokeLinecap="round" />)}
        </g>
      );
    case 'arm':
      return (
        <g className={cls}>
          <path d={`M${f(l.x)} ${f(l.y)}L${f(ex)} ${f(ey)}`} stroke={stroke} strokeWidth={f(l.width + 1.6)} strokeLinecap="round" opacity="0.45" />
          <path d={`M${f(l.x)} ${f(l.y)}L${f(ex)} ${f(ey)}`} stroke={fill} strokeWidth={f(l.width)} strokeLinecap="round" />
          <circle cx={f(ex)} cy={f(ey)} r={f(l.width * 0.62)} fill={colors.bodyLight} stroke={stroke} strokeWidth="0.8" />
        </g>
      );
    case 'flipper': {
      const nx = -Math.sin(a);
      const ny = Math.cos(a);
      return (
        <path
          className="g2-fin"
          d={`M${f(l.x - nx * l.width * 0.5)} ${f(l.y - ny * l.width * 0.5)}Q${f(ex + nx * l.width)} ${f(ey + ny * l.width)} ${f(ex)} ${f(ey)}Q${f(l.x + nx * l.width * 1.4)} ${f(l.y + ny * l.width * 1.4)} ${f(l.x + nx * l.width * 0.5)} ${f(l.y + ny * l.width * 0.5)}Z`}
          fill={colors.secondary}
          stroke={stroke}
          strokeWidth="1"
          opacity="0.92"
        />
      );
    }
    case 'mechleg': {
      const mx = (l.x + ex) / 2;
      const my = (l.y + ey) / 2;
      return (
        <g className={cls}>
          <path d={`M${f(l.x)} ${f(l.y)}L${f(mx)} ${f(my)}L${f(ex)} ${f(ey)}`} stroke="#6d7690" strokeWidth={f(l.width)} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d={`M${f(l.x)} ${f(l.y)}L${f(mx)} ${f(my)}L${f(ex)} ${f(ey)}`} stroke="#b7c2dc" strokeWidth={f(l.width * 0.35)} strokeLinecap="round" fill="none" opacity="0.6" />
          <circle cx={f(mx)} cy={f(my)} r={f(l.width * 0.42)} fill="#3b4258" stroke={colors.accent} strokeWidth="1" />
          <rect x={f(ex - l.width * 0.75)} y={f(ey - l.width * 0.15)} width={f(l.width * 1.5)} height={f(l.width * 0.45)} rx="2" fill="#4a5370" />
        </g>
      );
    }
    case 'pseudopod':
      return (
        <g className={cls}>
          <path d={`M${f(l.x)} ${f(l.y)}Q${f((l.x + ex) / 2)} ${f(ey + l.width)} ${f(ex)} ${f(ey)}`} stroke={fill} strokeWidth={f(l.width)} strokeLinecap="round" fill="none" />
          <circle cx={f(ex)} cy={f(ey)} r={f(l.width * 0.45)} fill={colors.accentGlow} />
        </g>
      );
  }
}
